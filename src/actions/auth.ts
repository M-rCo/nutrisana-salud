"use server";

/**
 * src/actions/auth.ts — Server Action de Autenticación con Auditoría
 *
 * Login de desarrollo: genera un JWT firmado con jose y lo inyecta como cookie
 * HttpOnly para que el middleware pueda verificarlo en el Edge.
 *
 * ⚠️ PRODUCCIÓN: reemplazar la validación de credenciales por una consulta
 * real a Supabase Auth (supabase.auth.signInWithPassword).
 */

import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { logSecurityEvent } from "@/lib/audit";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET no configurado o demasiado corto.");
  }
  return new TextEncoder().encode(secret);
}

import bcrypt from "bcryptjs";

export async function loginAction(formData: FormData) {
  const email      = (formData.get("email") as string | null)?.trim().toLowerCase() ?? "";
  const contrasena = (formData.get("contrasena") as string | null) ?? "";
  const rol        = (formData.get("rol")   as string | null) ?? "NUTRICIONISTA";

  // Validación mínima de campos
  if (!email || !email.includes("@")) {
    logSecurityEvent({
      actorId:  "anonymous",
      action:   "LOGIN_FALLIDO",
      metadata: { motivo: "email_invalido", emailIntentado: email.substring(0, 20) },
    });
    return { success: false, error: "Email inválido." };
  }

  if (!contrasena) {
    return { success: false, error: "La contraseña es requerida." };
  }

  if (!["ADMIN", "NUTRICIONISTA"].includes(rol)) {
    logSecurityEvent({
      actorId:  "anonymous",
      action:   "LOGIN_FALLIDO",
      metadata: { motivo: "rol_invalido", rolIntentado: rol },
    });
    return { success: false, error: "Rol inválido." };
  }

  console.log("DEBUG: Intentando conectar a DB...");
  let usuarioDb;
  try {
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error("DB_TIMEOUT")), 8000);
    });

    usuarioDb = await Promise.race([
      prisma.usuario.findUnique({ where: { email } }),
      timeoutPromise
    ]);
  } catch (error: any) {
    console.error("DETALLE ERROR DB:", error);
    if (error.message === "DB_TIMEOUT") {
      return { success: false, error: "Servidor saturado o sin conexión. Reintente." };
    }
    return { success: false, error: "Error interno de base de datos." };
  }

  if (!usuarioDb) {
    logSecurityEvent({
      actorId:  "anonymous",
      action:   "LOGIN_FALLIDO",
      metadata: { motivo: "usuario_no_existe", emailIntentado: email },
    });
    return { success: false, error: "Credenciales inválidas." };
  }

  if (!usuarioDb.isActive) {
    return { success: false, error: "Esta cuenta ha sido desactivada." };
  }

  // Verificar la contraseña
  const passwordMatch = await bcrypt.compare(contrasena, (usuarioDb as any).contrasena || "");
  
  if (!passwordMatch) {
    logSecurityEvent({
      actorId:  usuarioDb.id,
      action:   "LOGIN_FALLIDO",
      metadata: { motivo: "contrasena_incorrecta" },
    });
    return { success: false, error: "Credenciales inválidas." };
  }

  if (usuarioDb.rol !== rol) {
    return { success: false, error: "No tienes permisos para acceder con este rol." };
  }

  // Firmar el JWT con 8 horas de vida
  const token = await new SignJWT({
    sub:   usuarioDb.id,
    rol:   usuarioDb.rol,
    email: usuarioDb.email,
    nombre: usuarioDb.nombre,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(getJwtSecret());

  // Inyectar cookie segura — el middleware la leerá en cada request
  const cookieStore = await cookies();
  cookieStore.set("nutrisana_session", token, {
    httpOnly: true,           // Inaccesible desde JS del cliente (anti-XSS)
    secure:   process.env.NODE_ENV === "production",
    sameSite: "strict",       // Inmune a ataques CSRF
    path:     "/",
    maxAge:   60 * 60 * 8,   // 8 horas en segundos
  });

  // ── Auditoría: Login exitoso ───────────────────────────────────────────────
  logSecurityEvent({
    actorId:  usuarioDb.id,
    action:   "LOGIN_EXITOSO",
    metadata: { email, rol: usuarioDb.rol },
  });

  // Redirigir al dashboard principal
  redirect("/");
}

export async function getSessionAction() {
  const cookieStore = await cookies();
  const token = cookieStore.get("nutrisana_session")?.value;
  
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    return {
      id: payload.sub as string,
      email: payload.email as string,
      rol: payload.rol as "ADMIN" | "NUTRICIONISTA",
      nombre: payload.nombre as string || (payload.email as string).split("@")[0],
    };
  } catch (error) {
    return null;
  }
}

export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete("nutrisana_session");
  redirect("/login");
}
