"use server";

/**
 * efca.actions.ts — Fortified EFCA Token System
 *
 * MEJORAS DE SEGURIDAD (vs. versión anterior):
 *   · generarTokenEfca:    Firma un JWT criptográfico (HS256/jose) con
 *     expiración de 2 horas. El JWT wrappea el UUID del token de BD.
 *     Doble capa: JWT expira + token en BD puede estar quemado.
 *   · verificarTokenEfca:  Primero verifica la firma JWT (falla en ~0ms
 *     si está alterado o expirado) ANTES de hacer el round-trip a la BD.
 *     Previene ataques de enumeración de IDs en la BD.
 *   · enviarRespuestaEfca: Transacción atómica con re-verificación del token
 *     dentro de la TX — previene Race Conditions de doble submit.
 *   · Mensajes de error uniformes — no revelan si el token existe o no.
 */

import { PrismaClient } from "@prisma/client";
import { cookies } from "next/headers";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { SignJWT, jwtVerify } from "jose";

const prisma = new PrismaClient();

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS CRIPTOGRÁFICOS INTERNOS
// ─────────────────────────────────────────────────────────────────────────────

function getEfcaSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("[EFCA] JWT_SECRET no configurado o demasiado corto.");
  }
  return new TextEncoder().encode(secret);
}

/**
 * Genera un JWT firmado que contiene el UUID del token de BD.
 * Expira en 2 horas — si el atacante intercepta el link, tiene una
 * ventana muy corta de oportunidad incluso si el token aún no está quemado.
 */
async function firmarTokenJwt(tokenId: string): Promise<string> {
  return new SignJWT({ tid: tokenId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("2h")
    .setIssuer("nutrisana:efca")
    .setAudience("nutrisana:paciente")
    .sign(getEfcaSecret());
}

/**
 * Verifica la firma del JWT y extrae el UUID interno del token.
 * Lanza excepción si el JWT está manipulado, expirado o tiene
 * issuer/audience incorrectos — sin round-trip a la BD.
 */
async function verificarFirmaJwt(tokenString: string): Promise<string> {
  const { payload } = await jwtVerify(tokenString, getEfcaSecret(), {
    algorithms: ["HS256"],
    issuer:   "nutrisana:efca",
    audience: "nutrisana:paciente",
  });

  const tokenId = payload.tid;
  if (typeof tokenId !== "string" || !tokenId) {
    throw new Error("JWT payload inválido: falta tid.");
  }
  return tokenId;
}

// ─────────────────────────────────────────────────────────────────────────────
// HELPER — Verificación de sesión (solo para acciones que requieren auth)
// ─────────────────────────────────────────────────────────────────────────────
async function getAuthenticatedUserId(): Promise<string> {
  const cookieStore = await cookies();
  const token = cookieStore.get('nutrisana_session')?.value;
  
  if (!token) {
    throw new Error('Unauthorized');
  }

  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET!);
    const { payload } = await jwtVerify(token, secret);
    
    const userId = payload.sub || payload.id;
    if (!userId) throw new Error('Invalid token payload');
    
    return String(userId);
  } catch (error) {
    console.error("[Auth] Token verification failed:", error);
    throw new Error("Unauthorized");
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// HELPER — Sanitización de texto libre contra XSS y PDF Injection
// ─────────────────────────────────────────────────────────────────────────────
function stripHtml(str: string): string {
  return str
    .replace(/<[^>]*>/g, "")          // elimina etiquetas HTML
    .replace(/&[a-z]+;/gi, "")        // elimina entidades HTML
    .replace(/[\x00-\x1F\x7F]/g, "")  // elimina caracteres de control
    .trim();
}

// ─────────────────────────────────────────────────────────────────────────────
// SCHEMA ZOD — Validación estricta de la respuesta EFCA del paciente
//
// Campos con LÍMITE y stripHtml para prevenir XSS Stored y DoS.
// NO incluye `observaciones_clinicas` — ese campo es exclusivo del
// Server Action autenticado de la nutricionista.
// ─────────────────────────────────────────────────────────────────────────────
const EfcaRespuestaSchema = z.object({
  // Escala Likert 1-5 para 16 preguntas
  respuestas: z
    .array(
      z.coerce.number()
        .int("La respuesta debe ser un número entero.")
        .min(1, "El valor mínimo es 1.")
        .max(5, "El valor máximo es 5.")
    )
    .length(16, "Debes responder a las 16 preguntas del cuestionario."),
});

// ─────────────────────────────────────────────────────────────────────────────
// 1. GENERAR TOKEN EFCA (Magic Link)
//
// REQUIERE AUTENTICACIÓN — solo la nutricionista puede emitir links.
//
// Arquitectura Zero Trust implementada:
//   · El tokenId (UUID) es la ÚNICA referencia que viaja al exterior.
//   · El pacienteId NUNCA se expone en la URL ni en el response al frontend.
//   · El nutricionistaId se extrae del JWT, no del payload.
//   · TTL de 24 horas — evita links permanentes flotando en correos viejos.
// ─────────────────────────────────────────────────────────────────────────────
export async function generarTokenEfca(pacienteId: string) {
  try {
    const userId = await getAuthenticatedUserId();

    // Leer el rol del usuario desde Prisma para autorizar a los ADMINs
    const usuarioDb = await prisma.usuario.findUnique({
      where: { id: userId },
      select: { rol: true },
    });
    const esAdmin = usuarioDb?.rol === "ADMIN";

    // IDOR Guard: Validar que el paciente existe y pertenece al nutricionista
    const paciente = await prisma.paciente.findFirst({
      where: {
        id: pacienteId,
        ...(esAdmin ? {} : { nutricionistaId: userId }),
      },
    });

    if (!paciente) {
      throw new Error("Paciente no encontrado o acceso no autorizado.");
    }

    // ── MEJORA DE SEGURIDAD: TTL reducido a 2 horas ───────────────────────
    // Reducción de 24h → 2h minimiza la ventana de ataque si el link
    // es interceptado o reenviado por un tercero.
    const expiraEn = new Date();
    expiraEn.setHours(expiraEn.getHours() + 2);

    // Crear el registro en BD primero para obtener el UUID
    const tokenBd = await prisma.efcaToken.create({
      data: {
        pacienteId,
        nutricionistaId: userId,
        usado: false,
        expiraEn,
      },
      select: { id: true },
    });

    // ── MEJORA DE SEGURIDAD: Firmar el UUID con JWT (HS256) ──────────────
    // El link público ahora contiene un JWT firmado, no el UUID crudo.
    // Ventajas:
    //   1. Expiración criptográfica independiente (el JWT ya no es válido
    //      a las 2h aunque el registro en BD no haya sido quemado).
    //   2. El UUID interno queda ofuscado — un atacante no puede enumerar
    //      IDs de tokens probando UUIDs directamente.
    //   3. La firma detecta cualquier manipulación del token en tránsito.
    const tokenJwt = await firmarTokenJwt(tokenBd.id);

    // tokenJwt es lo que se embebe en la URL del magic link:
    // https://nutrisana.com/efca/{tokenJwt}
    return { success: true, tokenId: tokenJwt };

  } catch (error: any) {
    console.error("🔥 ERROR REAL EFCA:", error);
    // Error genérico al cliente — no revelar detalles internos
    return { success: false, error: "No se pudo generar el enlace de evaluación." };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. VERIFICAR TOKEN EFCA (Lectura pública — NO requiere autenticación)
//
// El paciente accede a /efca/[tokenId] y el frontend llama a esta función.
//
// Principios de seguridad implementados:
//   · Respuesta idéntica para "token inexistente", "ya usado" y "expirado"
//     → Previene enumeración de tokens (timing/oracle attack).
//   · Solo retorna `aliasPaciente` (primer nombre) — CERO PII completa.
//   · El `pacienteId` real NUNCA sale de este servidor hacia el cliente.
// ─────────────────────────────────────────────────────────────────────────────
export async function verificarTokenEfca(tokenString: string) {
  try {
    // ── CAPA 1: Verificación Criptográfica JWT (sin round-trip a BD) ────────
    // Si el JWT está manipulado, expirado o tiene firma incorrecta,
    // jwtVerify() lanza excepción aquí en ~0ms — antes de hacer ninguna
    // consulta a la base de datos. Esto previene ataques de enumeración
    // que intentan forzar UUIDs aleatoriamente.
    let tokenId: string;
    try {
      tokenId = await verificarFirmaJwt(tokenString);
    } catch {
      // Firma inválida, expirada o manipulada — respuesta idéntica al caso
      // de "token quemado" para no revelar el tipo de fallo (timing oracle).
      return { valido: false, error: "Enlace inválido o expirado." };
    }

    // ── CAPA 2: Verificación de Estado en BD (Anti-Replay) ───────────────
    // Aunque el JWT sea criptográficamente válido (aún dentro del TTL de 2h),
    // el token puede estar quemado si el paciente ya completó el test.
    const token = await prisma.efcaToken.findUnique({
      where: { id: tokenId },
      select: {
        id:       true,
        usado:    true,
        expiraEn: true,
        paciente: {
          select: {
            nombre: true, // Solo el nombre — sin UUID, email, teléfono
          },
        },
      },
    });

    // Respuesta idéntica para todos los casos de fallo — no revelar detalles
    if (!token || token.usado || token.expiraEn < new Date()) {
      return { valido: false, error: "Enlace inválido o expirado." };
    }

    // Alias de privacidad: solo el primer nombre del paciente
    const primerNombre = token.paciente.nombre.trim().split(" ")[0];

    return {
      valido: true,
      aliasPaciente: primerNombre,
    };

  } catch (error) {
    return { valido: false, error: "Enlace inválido o expirado." };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. ENVIAR RESPUESTA EFCA (Escritura pública — NO requiere autenticación)
//
// El paciente envía el formulario completado.
//
// Arquitectura de seguridad:
//   · `data` tipado como `unknown` — Zod es la única frontera de confianza.
//   · El `pacienteId` se extrae del TOKEN en la BD, jamás del frontend.
//   · La transacción atómica quema el token y guarda la respuesta en un
//     solo bloque — previene Race Conditions por doble clic.
//   · Upsert en `EfcaRespuesta` — un paciente solo tiene un test activo.
//   · Errores internos de Prisma nunca llegan al cliente (SAST-17).
// ─────────────────────────────────────────────────────────────────────────────
export async function enviarRespuestaEfca(tokenString: string, data: unknown) {
  try {
    // ── 1. Validación Zod ANTES de cualquier operación ──────────────────────
    const parseResult = EfcaRespuestaSchema.safeParse(data);
    if (!parseResult.success) {
      const firstError = parseResult.error.issues[0]?.message ?? "Datos inválidos.";
      return { success: false, error: firstError };
    }
    const validated = parseResult.data;

    // ── 2. Verificación Criptográfica Inicial (Extraer UUID real) ───────────
    // El frontend envía el JWT firmado, no el UUID crudo.
    // verificarFirmaJwt() valida firma HS256, expiración e issuer/audience
    // ANTES de hacer ningún round-trip a la base de datos.
    // Si el token está manipulado o expirado falla aquí en ~0ms.
    let tokenId: string;
    try {
      tokenId = await verificarFirmaJwt(tokenString);
    } catch {
      return { success: false, error: "Enlace inválido, expirado o corrompido." };
    }

    // ── 3. Transacción atómica: verificar en BD + upsert + quemar ──────────
    await prisma.$transaction(async (tx) => {
      // Re-verificar el token dentro de la TX para prevenir Race Conditions
      // (doble submit simultáneo). Solo uno de los requests encontrará
      // el token con `usado: false`; el otro recibirá TOKEN_QUEMADO.
      const tokenDb = await tx.efcaToken.findUnique({
        where: { id: tokenId },
        select: {
          id:         true,
          usado:      true,
          expiraEn:   true,
          pacienteId: true, // ← nunca viene del frontend, siempre de la BD
        },
      });

      if (!tokenDb || tokenDb.usado || tokenDb.expiraEn < new Date()) {
        throw new Error("TOKEN_QUEMADO");
      }

      // Upsert de resultados clínicos
      // `pacienteId` proviene del token verificado en BD, jamás del request.
      await tx.efcaRespuesta.upsert({
        where: { pacienteId: tokenDb.pacienteId },
        update: { respuestas: validated.respuestas },
        create: {
          pacienteId: tokenDb.pacienteId,
          respuestas: validated.respuestas,
        },
      });

      // Quemar el token — cualquier reintento posterior fallará aquí
      await tx.efcaToken.update({
        where: { id: tokenId },
        data: { usado: true },
      });
    });

    return { success: true };

  } catch (error: any) {
    if (error.message === "TOKEN_QUEMADO") {
      return { success: false, error: "Esta evaluación ya fue completada." };
    }
    console.error("[EFCA Submit Error]:", error);
    return { success: false, error: "Error interno al procesar tu evaluación." };
  }
}


// ─────────────────────────────────────────────────────────────────────────────
// 4. AGREGAR OBSERVACIONES CLÍNICAS (Solo para la nutricionista autenticada)
//
// REQUIERE AUTENTICACIÓN — el campo `observaciones_clinicas` es exclusivo
// del profesional de salud. El paciente no tiene acceso a esta función.
// ─────────────────────────────────────────────────────────────────────────────
export async function agregarObservacionesEfca(
  pacienteId: string,
  observaciones: string
) {
  try {
    // AUTH: Solo nutricionistas autenticadas pueden escribir observaciones
    const userId = await getAuthenticatedUserId();

    // Leer el rol del usuario desde Prisma para autorizar a los ADMINs
    const usuarioDb = await prisma.usuario.findUnique({
      where: { id: userId },
      select: { rol: true },
    });
    const esAdmin = usuarioDb?.rol === "ADMIN";

    // Verificar que el paciente existe y aplicar IDOR guard condicional
    const paciente = await prisma.paciente.findFirst({
      where: {
        id: pacienteId,
        ...(esAdmin ? {} : { nutricionistaId: userId }),
      },
      select: { id: true },
    });

    if (!paciente) {
      return { success: false, error: "Paciente no encontrado o acceso denegado." };
    }

    // Sanitizar y truncar las observaciones clínicas
    const obs = stripHtml(observaciones).slice(0, 3000);

    await prisma.efcaRespuesta.update({
      where: { pacienteId },
      data: { observaciones_clinicas: obs },
    });

    return { success: true };

  } catch (error) {
    return {
      success: false,
      error: "Error interno del servidor al guardar las observaciones.",
    };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. RESETEAR RESPUESTA EFCA (Solo para la nutricionista autenticada)
//
// Elimina la respuesta actual del paciente para permitir que rellene un test nuevo.
// ─────────────────────────────────────────────────────────────────────────────
export async function resetearEfcaRespuesta(pacienteId: string) {
  try {
    const userId = await getAuthenticatedUserId();

    const usuarioDb = await prisma.usuario.findUnique({
      where: { id: userId },
      select: { rol: true },
    });
    const esAdmin = usuarioDb?.rol === "ADMIN";

    // Validar el acceso (RBAC) al paciente a resetear
    const paciente = await prisma.paciente.findFirst({
      where: {
        id: pacienteId,
        ...(esAdmin ? {} : { nutricionistaId: userId }),
      },
      select: { id: true },
    });

    if (!paciente) {
      return { success: false, error: "Paciente no encontrado o acceso denegado." };
    }

    // Eliminar la respuesta EFCA
    await prisma.efcaRespuesta.delete({
      where: { pacienteId },
    });

    // Revalidar para que el Frontend actualice el estado del componente
    revalidatePath("/");
    return { success: true };

  } catch (error: any) {
    console.error("🔥 ERROR AL RESETEAR EFCA:", error);
    // Si borramos algo inexistente u otro error
    return { success: false, error: error?.message || "No se pudo resetear el test." };
  }
}
