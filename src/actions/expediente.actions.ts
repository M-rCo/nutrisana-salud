"use server";

import { z } from "zod";
import { cookies } from "next/headers";
import { jwtVerify } from "jose";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// ─────────────────────────────────────────────────────────────────────────────
// HELPER — Verificación de sesión (SAST-09)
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
// HELPER — Sanitización de texto libre contra XSS y caracteres de control
// Se aplica a first_name, last_name y notes antes de la validación Zod.
// ─────────────────────────────────────────────────────────────────────────────
function stripHtml(str: string): string {
  return str
    .replace(/<[^>]*>/g, "")        // elimina etiquetas HTML
    .replace(/&[a-z]+;/gi, "")      // elimina entidades HTML
    .replace(/[\x00-\x1F\x7F]/g, "") // elimina caracteres de control (null bytes, etc.)
    .trim();
}

// ─────────────────────────────────────────────────────────────────────────────
// ESQUEMA ZOD — Validación estricta del payload de expediente (SAST-09)
//
// Reglas aplicadas:
//   · dni         → exactamente 8 dígitos numéricos (formato peruano)
//   · device_type → enum cerrado — rechaza cualquier valor fuera del conjunto
//   · first_name  → max 100 chars, sin HTML
//   · last_name   → max 100 chars, sin HTML
//   · birth_date  → formato ISO YYYY-MM-DD opcional
//   · gender      → enum cerrado opcional
//   · phone       → string corto opcional (no se valida formato para flexibilidad)
//   · email       → email válido opcional
//   · notes       → max 2000 chars opcional
//   · metrics     → objeto libre (JSONB OCR) — validación estructural relegada al OCR action
// ─────────────────────────────────────────────────────────────────────────────
const ExpedientePayloadSchema = z.object({
  clinic_id:   z.string().uuid("clinic_id debe ser un UUID válido."),

  dni: z
    .string()
    .regex(/^\d{8}$/, "El DNI debe contener exactamente 8 dígitos numéricos."),

  first_name: z
    .string()
    .min(2, "El nombre debe tener al menos 2 caracteres.")
    .max(100, "El nombre no puede superar los 100 caracteres.")
    .transform(stripHtml),

  last_name: z
    .string()
    .min(2, "El apellido debe tener al menos 2 caracteres.")
    .max(100, "El apellido no puede superar los 100 caracteres.")
    .transform(stripHtml),

  birth_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Formato de fecha inválido. Se esperaba YYYY-MM-DD.")
    .optional(),

  gender: z.enum(["Masculino", "Femenino", "Otro"]).optional(),

  phone: z.string().max(20).optional(),

  email: z.string().email("Formato de email inválido.").optional(),

  device_type: z.enum([
    "InBody_120",
    "InBody_770s",
    "Tanita_BC_568",
    "Manual",
    "Otro",
  ]),

  evaluation_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Formato de fecha inválido.")
    .optional(),

  metrics: z.record(z.string(), z.unknown()),

  notes: z
    .string()
    .max(2000, "Las notas no pueden superar los 2000 caracteres.")
    .transform(stripHtml)
    .optional(),
});

// Tipo inferido del schema validado (reemplaza la interfaz manual anterior)
export type ExpedientePayload = z.infer<typeof ExpedientePayloadSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// TIPOS DE RESPUESTA
// ─────────────────────────────────────────────────────────────────────────────
export interface ExpedienteResponse {
  success: boolean;
  error?: string;
  data?: any;
}

// ─────────────────────────────────────────────────────────────────────────────
// SERVER ACTION PRINCIPAL — Registro de Expediente
//
// Flujo de seguridad:
//   1. Verificar sesión (SAST-09)
//   2. Validar y sanitizar payload con Zod (SAST-09)
//   3. Upsert lógico: buscar por DNI o crear paciente nuevo
//   4. Insertar evaluación biométrica
//   5. Errores internos de Supabase nunca llegan al cliente (SAST-18)
// ─────────────────────────────────────────────────────────────────────────────
export async function registrarExpedienteAction(
  payload: unknown            // `unknown` en lugar de `ExpedientePayload` — Zod es quien valida
): Promise<ExpedienteResponse> {
  try {

    // ── 1. Verificar sesión ───────────────────────────────────────────────
    await getAuthenticatedUserId();

    // ── 2. Validación estricta con Zod ────────────────────────────────────
    const parseResult = ExpedientePayloadSchema.safeParse(payload);

    if (!parseResult.success) {
      // Retorna el primer error de validación como mensaje legible
      // Zod usa .issues (no .errors) en versiones recientes
      const firstError = parseResult.error.issues[0]?.message
        ?? "Datos de entrada inválidos o malformados.";
      return { success: false, error: firstError };
    }

    const data: ExpedientePayload = parseResult.data;

    // ── 3. Búsqueda o inserción del paciente (Upsert por DNI) ─────────────
    let patientId: string;

    const existingPatients = await prisma.$queryRaw<any[]>`
      SELECT id FROM patients WHERE dni = ${data.dni} LIMIT 1
    `;

    if (existingPatients && existingPatients.length > 0) {
      patientId = existingPatients[0].id;
    } else {
      const insertedPatients = await prisma.$queryRaw<any[]>`
        INSERT INTO patients (clinic_id, dni, first_name, last_name, birth_date, gender, phone, email)
        VALUES (${data.clinic_id}::uuid, ${data.dni}, ${data.first_name}, ${data.last_name}, ${data.birth_date ? new Date(data.birth_date) : null}, ${data.gender ?? null}, ${data.phone ?? null}, ${data.email ?? null})
        RETURNING id
      `;

      if (!insertedPatients || insertedPatients.length === 0) {
        throw new Error("DB_INSERT_PATIENT_ERROR");
      }

      patientId = insertedPatients[0].id;
    }

    // ── 4. Insertar evaluación biométrica ─────────────────────────────────
    const insertedEvaluations = await prisma.$queryRaw<any[]>`
      INSERT INTO biometric_evaluations (patient_id, device_type, evaluation_date, metrics, notes)
      VALUES (${patientId}::uuid, ${data.device_type}, ${data.evaluation_date ? new Date(data.evaluation_date) : null}, ${data.metrics}::jsonb, ${data.notes ?? null})
      RETURNING id
    `;

    if (!insertedEvaluations || insertedEvaluations.length === 0) {
      throw new Error("DB_INSERT_EVALUATION_ERROR");
    }

    // ── 5. Éxito ──────────────────────────────────────────────────────────
    return {
      success: true,
      data: {
        patient_id:    patientId,
        evaluation_id: insertedEvaluations[0].id,
      },
    };

  } catch (error) {
    // SAST-18 / SAST-09: Los mensajes internos de Supabase/PostgreSQL
    // nunca llegan al cliente — siempre se retorna un mensaje genérico.
    return {
      success: false,
      error: "Error interno del servidor al registrar el expediente. Por favor, intenta de nuevo.",
    };
  }
}
