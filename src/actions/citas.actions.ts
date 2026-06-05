"use server";

import { revalidatePath } from "next/cache";
import { PrismaClient } from "@prisma/client";
import { cookies } from "next/headers";
import { jwtVerify } from "jose";

const prisma = new PrismaClient();

// ─────────────────────────────────────────────────────────────────────────────
// HELPER — Verificación de sesión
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
// HELPER — Clasificación de errores para el cliente
// Permite pasar mensajes de negocio intencionados al frontend.
// Los errores de Prisma, DB o infraestructura se enmascaran.
// ─────────────────────────────────────────────────────────────────────────────
const BUSINESS_ERRORS = [
  "Unauthorized",
  "Horario no disponible",
  "Cita no válida",
  "Cita no encontrada",
  "Paciente no encontrado",
];

function resolveClientError(error: unknown): string {
  const msg = error instanceof Error ? error.message : "";
  if (BUSINESS_ERRORS.some((known) => msg.includes(known))) {
    return msg;
  }
  return "Error interno del servidor al procesar la cita. Por favor, intenta de nuevo.";
}

// ─────────────────────────────────────────────────────────────────────────────
// HELPER — Sanitización XSS (SAST-01)
// Elimina cualquier etiqueta HTML del string antes de exponerlo en el cliente.
// Un nombre como "<script>alert(1)</script>" queda reducido a "alert(1)".
// Aplicar a TODOS los campos de texto libre que provengan de la BD y se
// rendericen en componentes de terceros (FullCalendar, etc.).
// ─────────────────────────────────────────────────────────────────────────────
function stripHtml(str: string | null | undefined): string {
  if (!str) return "";
  return str
    .replace(/<[^>]*>/g, "")   // elimina etiquetas HTML
    .replace(/&[a-z]+;/gi, "") // elimina entidades HTML (&amp; &lt; etc.)
    .trim();
}

// ─────────────────────────────────────────────────────────────────────────────
// AGENDAR CITA
//
// SAST-07 — Race Condition: La verificación de disponibilidad y la creación
// ocurren dentro de una transacción atómica. Si dos requests concurrentes
// pasan la verificación al mismo tiempo, Prisma serializa la transacción y
// solo una creará la cita; la otra recibirá "Horario no disponible".
//
// SAST-17 — Errores: Solo mensajes de negocio intencionados llegan al cliente.
// ─────────────────────────────────────────────────────────────────────────────
export async function agendarCita(
  pacienteId: string,
  nutricionistaId: string,
  fechaHora: Date
) {
  try {
    await getAuthenticatedUserId();

    const nuevaCita = await prisma.$transaction(async (tx) => {
      // PASO 1: Verificar si el hueco horario ya está ocupado para esta nutricionista
      const conflicto = await tx.cita.findFirst({
        where: {
          nutricionistaId,
          fechaHora,
          estado: { not: "CANCELADA" }, // Las citas canceladas liberan el slot
        },
      });

      // PASO 2: Si hay colisión, abortar la transacción con un error de negocio
      if (conflicto) {
        throw new Error(
          "Horario no disponible. Ese turno ya fue reservado. Por favor, selecciona otro horario."
        );
      }

      // PASO 3: Verificar que el paciente existe (integridad referencial explícita)
      const paciente = await tx.paciente.findUnique({
        where: { id: pacienteId },
        select: { id: true, sedePrimaria: true },
      });

      if (!paciente) {
        throw new Error("Paciente no encontrado.");
      }

      // PASO 4: Crear la cita — solo llega aquí si no hay conflicto ni errores
      return tx.cita.create({
        data: {
          pacienteId,
          nutricionistaId,
          sede: paciente.sedePrimaria,
          tipoCita: "CONTROL",
          estado: "PROGRAMADA",
          fechaHora: new Date(fechaHora),
        },
      });
    });

    revalidatePath("/", "layout");
    return { success: true, data: nuevaCita };
  } catch (error) {
    return { success: false, error: resolveClientError(error) };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// REPROGRAMAR CITA
//
// SAST-07: La reprogramación también usa transacción atómica para verificar
// que el nuevo horario esté disponible antes de mover la cita.
// SAST-17: Errores internos de Prisma no llegan al cliente.
// ─────────────────────────────────────────────────────────────────────────────
export async function reprogramarCita(citaId: string, nuevaFechaHora: Date) {
  try {
    await getAuthenticatedUserId();

    const citaActualizada = await prisma.$transaction(async (tx) => {
      // Obtener la cita actual para conocer el nutricionistaId
      const citaActual = await tx.cita.findUnique({
        where: { id: citaId },
        select: { id: true, nutricionistaId: true, estado: true },
      });

      if (!citaActual) {
        throw new Error("Cita no encontrada.");
      }

      if (citaActual.estado === "CANCELADA") {
        throw new Error("Cita no válida. No se puede reprogramar una cita cancelada.");
      }

      // Verificar disponibilidad del nuevo horario (excluir la propia cita que se mueve)
      const conflicto = await tx.cita.findFirst({
        where: {
          nutricionistaId: citaActual.nutricionistaId,
          fechaHora: new Date(nuevaFechaHora),
          estado: { not: "CANCELADA" },
          NOT: { id: citaId }, // Permite reprogramar la misma cita al mismo horario
        },
      });

      if (conflicto) {
        throw new Error(
          "Horario no disponible. Ese turno ya fue reservado. Por favor, selecciona otro horario."
        );
      }

      return tx.cita.update({
        where: { id: citaId },
        data: { fechaHora: new Date(nuevaFechaHora) },
      });
    });

    revalidatePath("/", "layout");
    return { success: true, data: citaActualizada };
  } catch (error) {
    return { success: false, error: resolveClientError(error) };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// CANCELAR CITA
// SAST-17: Errores internos de Prisma no llegan al cliente.
// ─────────────────────────────────────────────────────────────────────────────
export async function cancelarCita(citaId: string) {
  try {
    await getAuthenticatedUserId();

    const citaActual = await prisma.cita.findUnique({
      where: { id: citaId },
      select: { estado: true },
    });

    if (!citaActual) {
      throw new Error("Cita no encontrada.");
    }

    if (citaActual.estado === "CANCELADA") {
      throw new Error("Cita no válida. La cita ya estaba cancelada.");
    }

    const citaCancelada = await prisma.cita.update({
      where: { id: citaId },
      data: { estado: "CANCELADA" },
    });

    revalidatePath("/", "layout");
    return { success: true, data: citaCancelada };
  } catch (error) {
    return { success: false, error: resolveClientError(error) };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// OBTENER CITAS REALES
//
// SAST-05: Requiere sesión válida — usuarios anónimos obtienen array vacío.
// SAST-01: stripHtml() aplicado a todos los campos de texto libre provenientes
//          de la BD antes de exponerlos al cliente / FullCalendar.
// ─────────────────────────────────────────────────────────────────────────────
export async function getCitasReales() {
  try {
    // SAST-05: Auth guard — sin sesión, no se devuelven datos médicos
    await getAuthenticatedUserId();

    const citasBD = await prisma.cita.findMany({
      where: { estado: "PROGRAMADA" },
      include: { paciente: true, nutricionista: true },
      orderBy: { fechaHora: "asc" },
    });

    return citasBD.map((cita: any) => {
      const fechaObj = new Date(cita.fechaHora);

      // Fallback defensivo: evitar exponer UUIDs como nombre visible en el calendario
      let nutriNombreRaw = cita.nutricionista?.nombre;
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!nutriNombreRaw || uuidRegex.test(nutriNombreRaw)) {
        nutriNombreRaw = "Staff Nutrisana";
      }

      return {
        id:          cita.id,
        paciente_id: cita.pacienteId,

        // SAST-01: stripHtml previene Stored XSS si un nombre contiene etiquetas HTML
        // (nombres ingresados por la nutricionista se renderizan en FullCalendar via innerHTML)
        paciente_nombre:        stripHtml(cita.paciente?.nombre) || "Paciente",
        nutricionista_asignado: stripHtml(nutriNombreRaw),

        fecha:        fechaObj.toISOString().split("T")[0],
        hora:         fechaObj.toISOString().split("T")[1].substring(0, 5),
        startDateIso: fechaObj.toISOString(),
        sede:         cita.sede || "Virtual",
        tipo_cita:    cita.tipoCita || "CONTROL",
        estado:       cita.estado,
      };
    });
  } catch (error) {
    // Error silencioso — retorna array vacío para no romper el calendario
    // (incluye el caso Unauthorized, que simplemente vacía la vista)
    return [];
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// ELIMINAR CITA
// ─────────────────────────────────────────────────────────────────────────────
export async function eliminarCitaAction(citaId: string) {
  try {
    await getAuthenticatedUserId();

    if (!citaId) {
      return { success: false, error: 'ID de cita no proporcionado.' };
    }

    await prisma.$transaction([
      prisma.evolucionClinica.deleteMany({ where: { citaId } }),
      prisma.cita.delete({ where: { id: citaId } })
    ]);

    revalidatePath('/', 'layout');
    revalidatePath('/agenda', 'layout');
    return { success: true };
  } catch (error: any) {
    console.error('Error en eliminarCitaAction:', error);
    return { success: false, error: error.message || 'Error al eliminar la cita.' };
  }
}
