/**
 * src/lib/audit.ts — Motor de Trazabilidad Clínica (Audit Log)
 *
 * PROPÓSITO NORMATIVO:
 *   Registrar quién accede a qué PHI (Información de Salud Protegida),
 *   cuándo y desde dónde — cumplimiento Ley 29733 (Perú), ISO 27001 A.8.15,
 *   HIPAA § 164.312(b) y NIST CSF 2.0 DE.AE.
 *
 * FORMATO:
 *   JSON de una sola línea (NDJSON) — compatible con Datadog, CloudWatch,
 *   Loki, Logtail y cualquier pipeline de SIEM sin parseo adicional.
 *
 * NIVELES:
 *   - INFO:  Operaciones exitosas de lectura (acceso a expediente, listado).
 *   - WARN:  Intentos fallidos (login incorrecto, token inválido).
 *   - ERROR: Excepciones de seguridad (acceso denegado, manipulación).
 */

// ── Tipos de Eventos de Seguridad Auditables ──────────────────────────────────
// Tipado estricto: solo estos valores son válidos como `action`.
// Agregar nuevos eventos aquí antes de usarlos — nunca strings libres.
export type SecurityAction =
  // Autenticación
  | "LOGIN_EXITOSO"
  | "LOGIN_FALLIDO"
  | "LOGOUT"
  | "TOKEN_INVALIDO"
  | "TOKEN_EFCA_EXPIRADO"
  // Acceso a PHI (Información de Salud Protegida)
  | "ACCESO_EXPEDIENTE"
  | "ACCESO_LISTADO_PACIENTES"
  | "ACCESO_ANAMNESIS"
  | "ACCESO_EVOLUCION_CLINICA"
  // Escritura de PHI
  | "CREACION_PACIENTE"
  | "ACTUALIZACION_PACIENTE"
  | "ELIMINACION_PACIENTE"
  // EFCA
  | "LINK_EFCA_GENERADO"
  | "EFCA_COMPLETADO"
  | "EFCA_RESETADO"
  // IA
  | "GENERACION_DIETA_IA"
  | "GUARDRAIL_CLINICO_VIOLADO"
  // Administración
  | "REASIGNACION_NUTRICIONISTA"
  | "ACCESO_PANEL_ADMIN";

// ── Payload del Evento de Auditoría ──────────────────────────────────────────
export interface AuditEventPayload {
  /** ID del usuario que ejecuta la acción (nutricionista, admin, sistema). */
  actorId: string;
  /** Acción auditada — debe ser uno de los valores de SecurityAction. */
  action: SecurityAction;
  /** ID del recurso afectado (pacienteId, tokenId, etc.). Opcional. */
  targetId?: string;
  /** Campos adicionales contextuales (nunca incluir PHI completo). */
  metadata?: Record<string, string | number | boolean | null>;
  /** Request de Next.js para extraer IP y User-Agent. Opcional. */
  req?: {
    ip?: string;
    headers?: { get?: (name: string) => string | null };
  };
}

// ── Determinar el nivel de log por tipo de acción ────────────────────────────
function resolveLogLevel(action: SecurityAction): "info" | "warn" | "error" {
  if (
    action === "LOGIN_FALLIDO" ||
    action === "TOKEN_INVALIDO" ||
    action === "TOKEN_EFCA_EXPIRADO"
  ) return "warn";

  if (
    action === "ELIMINACION_PACIENTE" ||
    action === "GUARDRAIL_CLINICO_VIOLADO"
  ) return "error";

  return "info";
}

// ─────────────────────────────────────────────────────────────────────────────
// FUNCIÓN PRINCIPAL: logSecurityEvent()
//
// Emite un JSON estructurado de una sola línea a stdout.
// Compatible con cualquier pipeline de log (Datadog, CloudWatch, Vercel Logs).
//
// Ejemplo de salida:
// {"timestamp":"2026-04-19T04:00:00.000Z","level":"info","service":"nutrisana-clinical",
//  "action":"ACCESO_EXPEDIENTE","actorId":"usr_abc123","targetId":"pac_xyz789",
//  "ip":"190.84.x.x","userAgent":"Mozilla/5.0...","env":"production"}
// ─────────────────────────────────────────────────────────────────────────────
export function logSecurityEvent(payload: AuditEventPayload): void {
  const { actorId, action, targetId, metadata, req } = payload;

  // Extraer IP del request (Edge Runtime o Node.js)
  const ip =
    req?.ip ??
    req?.headers?.get?.("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";

  const userAgent = req?.headers?.get?.("user-agent") ?? "unknown";

  const logEntry = {
    timestamp:  new Date().toISOString(),
    level:      resolveLogLevel(action),
    service:    "nutrisana-clinical",
    action,
    actorId,
    ...(targetId   ? { targetId }   : {}),
    ...(metadata   ? { metadata }   : {}),
    ip,
    userAgent,
    env: process.env.NODE_ENV ?? "development",
  };

  // Emisión a stdout en NDJSON — ingestable directamente por cualquier SIEM
  const logFn = logEntry.level === "error"
    ? console.error
    : logEntry.level === "warn"
    ? console.warn
    : console.info;

  logFn(JSON.stringify(logEntry));

  // ─────────────────────────────────────────────────────────────────────────
  // BLOQUE DE PERSISTENCIA EN BD (Activar cuando el modelo Prisma esté listo)
  //
  // REQUISITO PREVIO en schema.prisma:
  //
  //   model AuditLog {
  //     id        String   @id @default(cuid())
  //     timestamp DateTime @default(now())
  //     action    String
  //     actorId   String
  //     targetId  String?
  //     ip        String?
  //     metadata  Json?
  //     createdAt DateTime @default(now())
  //   }
  //
  // ACTIVACIÓN (reemplazar el bloque anterior por este cuando esté disponible):
  //
  //   import { prisma } from "@/lib/prisma";
  //
  //   prisma.auditLog.create({
  //     data: {
  //       action:   logEntry.action,
  //       actorId:  logEntry.actorId,
  //       targetId: logEntry.targetId ?? null,
  //       ip:       logEntry.ip,
  //       metadata: logEntry.metadata ?? {},
  //     },
  //   }).catch((err) => {
  //     // Fallo de auditoría no debe interrumpir el flujo clínico — solo se registra
  //     console.error("[AuditLog] Error al persistir en BD:", err.message);
  //   });
  //
  // NOTA: Usar .catch() (no await) para que el flujo clínico no espere la BD.
  // ─────────────────────────────────────────────────────────────────────────
}
