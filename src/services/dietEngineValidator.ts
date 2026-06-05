import { z } from "zod";
import { Paciente, Alimento, PlatoTipico, ItemComida, PlantillaDieta } from "../types";

export type ValidationStatus = "ALLOWED" | "BLOCKED" | "WARNING" | "SUCCESS_WITH_FALLBACK";

export interface ValidationResult {
  status: ValidationStatus;
  message: string;
  recommendedProteinRange?: { min: number; max: number };
  suggestedDeficit?: number;
  usedFallback?: boolean;
}

export class DietEngineValidator {
  /**
   * REGLA 1: Alergias de Bloqueo Absoluto
   */
  static validateAllergies(paciente: Paciente, items: ItemComida[]): ValidationResult {
    const dc = paciente.datos_clinicos;
    const alergias = (dc?.anamnesis?.clinica?.alergias || "").toLowerCase();
    
    if (!alergias || alergias === "-" || alergias === "ninguna") {
      return { status: "ALLOWED", message: "Sin alergias restrictivas detectadas." };
    }

    const alergiasList = alergias.split(",").map((s: string) => s.trim()).filter((s: string) => s.length > 0);
    const itemsProblematicos: string[] = [];

    items.forEach(item => {
      const nombre = item.item.nombre.toLowerCase();
      // Solo buscamos ingredientes en platos armados
      const ingredientes = item.tipo === 'plato' ? (item.item as PlatoTipico).ingredientes?.toLowerCase() || "" : "";
      
      alergiasList.forEach((alergia: string) => {
        if (nombre.includes(alergia) || (ingredientes && ingredientes.includes(alergia))) {
          itemsProblematicos.push(item.item.nombre);
        }
      });
    });

    if (itemsProblematicos.length > 0) {
      const unicos = Array.from(new Set(itemsProblematicos));
      return {
        status: "BLOCKED",
        message: `⚠️ Bloqueo de Alergia: La dieta contiene alimentos incompatibles (${unicos.join(", ")}).`
      };
    }

    return { status: "ALLOWED", message: "Alergias validadas con éxito." };
  }

  /**
   * REGLA 2: Hipertrofia (Cálculo de Proteína)
   */
  static validateHypertrophy(paciente: Paciente): ValidationResult | null {
    const dc = paciente.datos_clinicos;
    const objetivo = dc?.anamnesis?.objetivos || "";

    if (objetivo === "Ganancia Muscular" || objetivo === "Aumento de Masa Magra") {
      const ultimaEval = dc?.evaluaciones?.[0]?.antropometria_general;
      const pesoKg = ultimaEval?.peso_kg || (paciente as any)?.citas?.[0]?.evolucion?.pesoKg || 0;
      const masaMuscular = ultimaEval?.masa_muscular_kg || (paciente as any)?.citas?.[0]?.evolucion?.masaMuscularKg || pesoKg;

      const factor = 2.0 + Math.random() * 0.5; // Factor e/ 2.0 y 2.5
      return {
        status: "ALLOWED",
        message: "Objetivo Hipertrofia: Se escalará la proteína.",
        recommendedProteinRange: { 
          min: Math.round(masaMuscular * 2.0), 
          max: Math.round(masaMuscular * 2.5) 
        }
      };
    }
    return null;
  }

  /**
   * REGLA 3: Restricción Metabólica y Bariátrica
   */
  static validateMetabolic(paciente: Paciente, imc: number): ValidationResult | null {
    const dc = paciente.datos_clinicos;
    const condiciones = (dc?.anamnesis?.clinica?.condiciones_medicas || "").toLowerCase();
    const bioquimica = (dc?.anamnesis?.alimentacion?.bioquimica || "").toLowerCase();

    const esIR = condiciones.includes("resistencia a la insulina") || bioquimica.includes("homa-ir");
    const esObesidadIII = imc >= 40;

    if (esIR || esObesidadIII) {
      return {
        status: "WARNING",
        message: "⚠️ Alerta Clínica: Paciente metabólicamente comprometido. Se requiere distribución Low-Carb / Bajo IG."
      };
    }
    return null;
  }

  /**
   * REGLA 4: El "Falso Flaco" (Recomposición)
   */
  static validateSkinnyFat(paciente: Paciente, imc: number, icc: number): ValidationResult | null {
    const dc = paciente.datos_clinicos;
    const sexo = dc?.generales?.sexo || "Masculino";
    const limiteICC = (sexo === "Masculino" || sexo === "Hombre") ? 0.85 : 0.82;

    if (imc < 25 && icc > limiteICC) {
      return {
        status: "SUCCESS_WITH_FALLBACK",
        message: "Detección de Recomposición Corporal: Déficit conservador sugerido.",
        suggestedDeficit: 250 // Promedio entre 200 y 300
      };
    }
    return null;
  }

  /**
   * REGLA 5: Fallback Universal (Idiot-Proof)
   */
  static applyUniversalFallback(paciente: Paciente): ValidationResult {
    const dc = paciente.datos_clinicos;
    const preferidas: string[] = dc?.anamnesis?.alimentacion?.alimentos_etiquetas || [];
    const rechazadas: string[] = dc?.anamnesis?.alimentacion?.aversiones || [];

    if (preferidas.length === 0 && rechazadas.length === 0) {
      return {
        status: "SUCCESS_WITH_FALLBACK",
        message: "ℹ️ Sin preferencias registradas. Se aplicó menú estándar.",
        usedFallback: true
      };
    }
    return { status: "ALLOWED", message: "Preferencias cargadas correctamente." };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// STRICT SCHEMA ENFORCEMENT — Zod v3
// Todos los campos generados por la IA están tipados estrictamente.
// Los campos de texto libre (despedida, cocina) son z.string() para
// prevenir "Payload Hallucinations" (arrays u objetos anidados ilegales).
// ─────────────────────────────────────────────────────────────────────────────

const AlimentoSchema = z.object({
  nombre:   z.string(),
  cantidad: z.union([z.string(), z.number()]),
  unidad:   z.string(),
});

const ComidaSchema = z.object({
  titulo:      z.string(),
  hora:        z.string(),
  alimentos:   z.array(AlimentoSchema),
  preparacion: z.string().optional(),
  macros:      z.object({
    calorias: z.union([z.string(), z.number()]).optional(),
    kcal:     z.union([z.string(), z.number()]).optional(),
    prot:     z.union([z.string(), z.number()]).optional(),
    carb:     z.union([z.string(), z.number()]).optional(),
    gras:     z.union([z.string(), z.number()]).optional(),
  }).optional(),
});

const DiaSchema = z.record(z.string(), z.array(ComidaSchema).nullable());

export const DietOutputSchema = z.object({
  // Días de la semana (ej. "Día 1" → array de comidas)
  "Día 1": z.array(ComidaSchema).nullable().optional(),
  "Día 2": z.array(ComidaSchema).nullable().optional(),
  "Día 3": z.array(ComidaSchema).nullable().optional(),
  "Día 4": z.array(ComidaSchema).nullable().optional(),
  "Día 5": z.array(ComidaSchema).nullable().optional(),
  "Día 6": z.array(ComidaSchema).nullable().optional(),
  "Día 7": z.array(ComidaSchema).nullable().optional(),

  // Biomecánica — campos planos (no anidados en sub-objeto)
  enfoque_deportivo:    z.string(),
  ejercicios_permitidos: z.array(z.string()),
  ejercicios_prohibidos: z.array(z.string()),

  // STRICT STRING ENFORCEMENT — La IA NO puede enviar objetos aquí
  recomendaciones_cocina:              z.string(),
  recomendaciones_personalizadas_cocina: z.string().optional(),
  despedida_motivacional:              z.string(),
}).passthrough(); // passthrough permite campos extra sin crashear

export type DietOutput = z.infer<typeof DietOutputSchema>;
