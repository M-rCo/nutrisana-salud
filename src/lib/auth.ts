/**
 * src/lib/auth.ts — Utilidad de Sesión Segura del Servidor
 *
 * PROPÓSITO DE SEGURIDAD:
 *   - Fuente ÚNICA y centralizada de "quién está autenticado".
 *   - Lee los headers inyectados por el Middleware (x-user-id, x-user-role)
 *     que ya fueron verificados criptográficamente en el Edge.
 *   - Como capa de defensa adicional, verifica también el JWT directamente
 *     desde las cookies si los headers no están disponibles (p. ej. en
 *     Server Actions invocados fuera del flujo de middleware).
 *   - Si no hay sesión válida devuelve null — el caller decide cómo manejar
 *     la ausencia (throw, redirect, etc.).
 *
 * USO en Server Actions:
 *   const session = await getServerSession();
 *   if (!session) throw new Error("Unauthorized");
 */

import { headers, cookies } from "next/headers";
import { jwtVerify } from "jose";

// ── Tipo de sesión segura ─────────────────────────────────────────────────────
export interface ServerSession {
  userId: string;
  rol: "ADMIN" | "NUTRICIONISTA" | "RECEPCIONISTA";
  email?: string;
}

// ── Helper interno: obtener el secret ────────────────────────────────────────
function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("[auth.ts] JWT_SECRET no configurado o demasiado corto.");
  }
  return new TextEncoder().encode(secret);
}

// ─────────────────────────────────────────────────────────────────────────────
// FUNCIÓN PRINCIPAL: getServerSession()
//
// Estrategia en dos capas (defensa en profundidad):
//   CAPA 1: Lee x-user-id / x-user-role inyectados por el Middleware.
//           Si existen, son de confianza (ya pasaron verificación criptográfica).
//   CAPA 2: Si los headers no están (Server Action directo, cron, etc.),
//           verifica el JWT de la cookie nutrisana_session directamente.
// ─────────────────────────────────────────────────────────────────────────────
export async function getServerSession(): Promise<ServerSession | null> {
  try {
    // ── CAPA 1: Headers inyectados por Middleware ───────────────────────────
    const headerStore = await headers();
    const userId = headerStore.get("x-user-id");
    const userRole = headerStore.get("x-user-role") as ServerSession["rol"] | null;

    if (userId && userRole) {
      return {
        userId,
        rol: userRole,
      };
    }

    // ── CAPA 2: Verificación directa del JWT desde cookies ──────────────────
    // (Fallback para contextos donde el middleware no inyecta headers)
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get("nutrisana_session")?.value;

    if (!sessionCookie) {
      return null;
    }

    const { payload } = await jwtVerify(sessionCookie, getJwtSecret(), {
      algorithms: ["HS256"],
    });

    const jwtUserId = payload.sub ?? (payload.userId as string | undefined);
    const jwtRole   = payload.rol as ServerSession["rol"] | undefined;
    const jwtEmail  = payload.email as string | undefined;

    if (!jwtUserId || !jwtRole) {
      console.warn("[auth.ts] JWT válido pero con payload incompleto.");
      return null;
    }

    return {
      userId: jwtUserId,
      rol:    jwtRole,
      email:  jwtEmail,
    };

  } catch (err) {
    // Token corrupto, expirado o manipulado
    console.warn("[auth.ts] getServerSession falló:", (err as Error).message);
    return null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// HELPER: requireSession()
//
// Versión estricta para Server Actions críticos. Lanza un error tipado si
// no hay sesión, evitando que el caller olvide el guard de autorización.
// ─────────────────────────────────────────────────────────────────────────────
export async function requireSession(): Promise<ServerSession> {
  const session = await getServerSession();
  if (!session) {
    throw new UnauthorizedError("Se requiere autenticación para esta operación.");
  }
  return session;
}

// ── Error tipado reutilizable en todos los Server Actions ────────────────────
export class UnauthorizedError extends Error {
  readonly statusCode = 401;
  constructor(message = "No autorizado") {
    super(message);
    this.name = "UnauthorizedError";
  }
}
