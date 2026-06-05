'use server';

import { generateObject, generateText } from 'ai';
import { google } from '@ai-sdk/google';
import { z } from 'zod';
import { cookies } from "next/headers";
import { jwtVerify } from "jose";
import { createHash } from 'crypto';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// ─────────────────────────────────────────────────────────────────────────────
// HELPER — Verificación de sesión
// ─────────────────────────────────────────────────────────────────────────────
async function getAuthenticatedUserId(): Promise<string> {
  const cookieStore = await cookies();
  const token = cookieStore.get('nutrisana_session')?.value;
  if (!token) throw new Error('Unauthorized');
  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET!);
    const { payload } = await jwtVerify(token, secret);
    const userId = payload.sub || payload.id;
    if (!userId) throw new Error('Invalid token payload');
    return String(userId);
  } catch (error) {
    throw new Error("Unauthorized");
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// HELPER — Pseudonimización
// ─────────────────────────────────────────────────────────────────────────────
function construirPerfilAnonimizado(datosPaciente: any, anamnesis: any) {
  let edadCalculada: number | string = 'No especificado';
  if (datosPaciente?.edad) edadCalculada = parseInt(datosPaciente.edad, 10);
  else if (datosPaciente?.fechaNacimiento) {
    const fn = new Date(datosPaciente.fechaNacimiento);
    const hoy = new Date();
    let edad = hoy.getFullYear() - fn.getFullYear();
    const m = hoy.getMonth() - fn.getMonth();
    if (m < 0 || (m === 0 && hoy.getDate() < fn.getDate())) edad--;
    edadCalculada = edad;
  }
  const primerNombre = datosPaciente?.nombre ? datosPaciente.nombre.trim().split(/\s+/)[0] : 'Paciente';
  const citaReciente = datosPaciente?.citas?.[0]?.evolucion || {};
  const pesoReal = citaReciente.pesoKg || datosPaciente?.pesoKg || 'No especificado';
  const tmbReal = citaReciente.tmbCalculada || 'No especificado';
  const getReal = citaReciente.getCalculado || (tmbReal !== 'No especificado' ? Math.round(tmbReal * 1.2) : 'No especificado');

  const sessionRef = createHash('sha256').update(`${datosPaciente?.id || 'unknown'}-${Date.now()}`).digest('hex').slice(0, 8);

  return {
    aliasPaciente: primerNombre, sessionRef, sexo: datosPaciente?.sexo || 'No especificado',
    edad: edadCalculada, tallaCm: datosPaciente?.tallaCm || 'No especificado',
    pesoKg: pesoReal, tmbKcal: tmbReal, getKcal: getReal,
    objetivo: anamnesis?.objetivo || 'No especificado'
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// ZOD SCHEMA
// ─────────────────────────────────────────────────────────────────────────────
const alimentoSchema = z.object({
  nombre: z.string(),
  cantidad: z.union([z.number(), z.string()]),
  unidad: z.string().describe("MEDIDAS CASERAS OBLIGATORIAS: Usa 'taza', 'cucharada', 'filete mediano', 'presa', 'vaso', 'puñado', 'rodaja'.")
});

const comidaSchema = z.object({
  titulo: z.string().describe("Nombre de la comida. DEBE SER SOLO 'Desayuno', 'Media Mañana', 'Almuerzo', 'Media Tarde' o 'Cena'."),
  hora: z.string(),
  macros: z.object({
    calorias: z.union([z.number(), z.string()]),
    prot: z.union([z.number(), z.string()]),
    carb: z.union([z.number(), z.string()]),
    gras: z.union([z.number(), z.string()]),
  }).describe("OBLIGATORIO: Macronutrientes totales de la comida."),
  preparacion: z.string().optional().describe("Instrucciones. Desayuno: VACÍO o MUY BREVE (1 línea max). Almuerzo/Cena: detallado. Snacks: vacío."),
  alimentos: z.array(alimentoSchema).describe("OBLIGATORIO. Desglose de cada ingrediente.")
});

const dietaSchema = z.object({
  "Día 1": z.array(comidaSchema).optional(),
  "Día 2": z.array(comidaSchema).optional(),
  "Día 3": z.array(comidaSchema).optional(),
  "Día 4": z.array(comidaSchema).optional(),
  "Día 5": z.array(comidaSchema).optional(),
  "Día 6": z.array(comidaSchema).optional(),
  "Día 7": z.array(comidaSchema).optional(),
  enfoque_deportivo: z.string().describe("Mensaje empático y motivador en primera persona escrito por una Fisioterapeuta."),
  ejercicios_permitidos: z.array(z.string()).describe("Array de 3 o 4 ejercicios. Prioriza rutinas en casa."),
  ejercicios_prohibidos: z.array(z.string()).describe("Array de 3 ejercicios contraindicados clínicamente."),
  recomendaciones_cocina: z.array(z.string()).describe("Array de tips nutricionales."),
  despedida_motivacional: z.string().describe("Escribe un mensaje final MUY cálido y humano.")
});

// ─────────────────────────────────────────────────────────────────────────────
// SERVER ACTION PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
export async function generarDietaConIAAction(plantillaBaseJson: any, datosPaciente: any, puntajeEfca: number | null = null) {
  try {
    await getAuthenticatedUserId();
    const dc = datosPaciente?.datos_clinicos;
    const anamnesis = dc?.anamnesis || datosPaciente?.anamnesis;
    const perfil = construirPerfilAnonimizado(datosPaciente, anamnesis);

    const systemPrompt = `Eres la IA Clínica de Nutrisana Salud. Especialidad: Nutrición y Fisioterapia en PÉRDIDA DE PESO.
OBLIGATORIO (ESTRUCTURA): Mantener 5 comidas al día.
OBLIGATORIO (MACRONUTRIENTES): Calcula e incluye las calorías y gramos de prot, carb y grasas en 'macros'.
OBLIGATORIO (MEDIDAS CASERAS): El paciente NO TIENE BALANZA. Usa "medio pepino", "1 filete".
OBLIGATORIO (PREPARACIÓN - REGLA ESTRICTA): 
- ALMUERZO y CENA: Detalla la receta paso a paso.
- DESAYUNO: LA PREPARACIÓN DEBE ESTAR VACÍA (omite el texto) si los ingredientes son comunes (pan, huevo, leche, café, avena). El paciente ya sabe prepararlos. Solo redacta una instrucción si es un plato complejo, y debe ser MUY BREVE (máximo 1 oración corta).
- MEDIA MAÑANA / MEDIA TARDE: Siempre vacío.`;

    const prompt = `Genera un plan nutricional exacto para:\n${JSON.stringify(perfil, null, 2)}`;

    const { object } = await generateObject({
      model: google('gemini-2.5-flash'),
      system: systemPrompt,
      prompt,
      schema: dietaSchema,
    });

    return { success: true, data: object };
  } catch (error: any) {
    return { success: false, data: plantillaBaseJson, error: 'Error interno de IA.' };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// GUARDADO EN PRISMA
// ─────────────────────────────────────────────────────────────────────────────
const ensureArray = (data: any) => {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (typeof data === 'object') return Object.values(data);
  return [data];
};

export async function guardarPlanNutricionalAction(pacienteId: string, payloadIA: any, objetivoCalorico: number, enfoque: string) {
  try {
    const userId = await getAuthenticatedUserId();
    if (!pacienteId) throw new Error("pacienteId es requerido");

    await prisma.planNutricional.updateMany({
      where: { pacienteId, isActive: true },
      data: { isActive: false }
    });

    const diasEntries = Object.entries(payloadIA || {}).filter(([key]) => key.toLowerCase().includes('d'));

    const nuevoPlan = await prisma.planNutricional.create({
      data: {
        pacienteId,
        creadorId: userId,
        objetivoCalorico: parseFloat(objetivoCalorico as any) || 0,
        enfoque: enfoque || "Equilibrado",
        isActive: true,
        enfoqueDeportivo: payloadIA.enfoque_deportivo || null,
        ejerciciosPermitidos: payloadIA.ejercicios_permitidos || payloadIA.ejerciciosPermitidos || null,
        ejerciciosProhibidos: payloadIA.ejercicios_prohibidos || payloadIA.ejerciciosProhibidos || null,
        recomendacionesCocina: payloadIA.recomendaciones_cocina || payloadIA.recomendacionesCocina || null,
        despedidaMotivacional: payloadIA.despedida_motivacional || payloadIA.despedidaMotivacional || null,
        dias: {
          create: diasEntries.map(([diaNombre, comidasRaw], dIdx) => {
            const comidasArray = ensureArray(comidasRaw);
            return {
              nombreDia: diaNombre || `Día ${dIdx + 1}`,
              orden: dIdx + 1,
              comidas: {
                create: comidasArray.map((comida: any, cIdx: number) => {
                  const m = comida?.macros || {};
                  const alimentosArray = ensureArray(comida?.alimentos);
                  return {
                    titulo: comida?.titulo || `Comida ${cIdx + 1}`,
                    hora: comida?.hora || "S/H",
                    orden: cIdx + 1,
                    kcalTotales: parseFloat(String(m.calorias ?? 0).replace(',', '.')) || 0,
                    proteinaGramos: parseFloat(String(m.prot ?? 0).replace(',', '.')) || 0,
                    carboGramos: parseFloat(String(m.carb ?? 0).replace(',', '.')) || 0,
                    grasaGramos: parseFloat(String(m.gras ?? 0).replace(',', '.')) || 0,
                    preparacion: comida?.preparacion || null,
                    alimentos: {
                      create: alimentosArray.map((alim: any) => ({
                        nombre: alim?.nombre || "Alimento",
                        cantidad: typeof alim?.cantidad === 'string' ? parseFloat(alim.cantidad.replace(',', '.')) || 1 : alim?.cantidad || 1,
                        unidad: alim?.unidad || "u"
                      }))
                    }
                  };
                })
              }
            };
          })
        }
      }
    });
    return { success: true, planId: nuevoPlan.id };
  } catch (error: any) {
    return { success: false, error: "Error de Prisma" };
  }
}

export async function obtenerPlanActivoAction(pacienteId: string) {
  try {
    return await prisma.planNutricional.findFirst({
      where: { pacienteId, isActive: true },
      include: { dias: { orderBy: { orden: 'asc' }, include: { comidas: { orderBy: { orden: 'asc' }, include: { alimentos: { orderBy: { nombre: 'asc' } } } } } } }
    });
  } catch (error) {
    return null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// NUEVO: OBTENER PLANTILLAS GLOBALES (BIBLIOTECA)
// ─────────────────────────────────────────────────────────────────────────────
export async function obtenerPlantillasGlobalesAction() {
  try {
    const userId = await getAuthenticatedUserId();

    const plantillas = await prisma.plantillaDieta.findMany({
      where: {
        OR: [
          { creadorId: null },
          { creadorId: userId }
        ]
      },
      orderBy: { creadoEn: 'asc' }
    });

    return { success: true, data: plantillas };
  } catch (error) {
    console.error("Error al obtener plantillas:", error);
    return { success: false, data: [] };
  }
}
