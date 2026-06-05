/**
 * src/lib/minsa_engine.ts
 * 
 * Motor Computacional de Nutrición Basado en Evidencia
 * Optimización de Macros Múltiplo-Enteros a través del Catálogo MINSA (Perú)
 */

// ---------------------------------------------------------------------------
// 1. INPUTS Y TIPOS (Base Estratégica)
// ---------------------------------------------------------------------------
export interface DietMacroTargets {
  targetCalories: number;
  proteinPercent: number; 
  carbPercent: number;    
  fatPercent: number;     
}

export type ExchangeCategory = "PROTEIN" | "FAT" | "CARB" | "VEGETABLE";

export interface ExchangeGroupConfig {
  id: string;
  name: string;
  category: ExchangeCategory;
  baseKcal: number;
  baseProtein: number;
  baseCarbs: number;
  baseFat: number;
}

// ---------------------------------------------------------------------------
// 2. OUTPUTS (Resultados del Plan)
// ---------------------------------------------------------------------------
export interface AssignedPortions {
  groupId: string;
  groupName: string;
  portions: number;
}

export interface DietEngineResult {
  distribution: AssignedPortions[];
  totals: { 
    kcal: number; 
    protein: number; 
    carbs: number; 
    fat: number; 
  };
  errorMargin: { 
    kcalDelta: number; 
    macrosDelta: { prot: number; carb: number; fat: number };
  };
  successStatus: "EXACT" | "ACCEPTABLE_DEVIATION" | "FAILED";
}

// ---------------------------------------------------------------------------
// 3. CALCULADOR METABÓLICO DE PRECISIÓN BIOMÉTRICA
// ---------------------------------------------------------------------------
export class MetabolicCalculator {
  /**
   * Calcula el Gasto Energético Total Diario (TDEE) usando la ecuación de Katch-McArdle.
   * Superior a Harris-Benedict porque considera masa magra sacada de InBody/Tanita.
   * 
   * @param leanBodyMassKg Masa libre de grasa (Muscular y Ósea) en Kilogramos.
   * @param activityMultiplier Factor de Actividad (Ej: 1.2 Sedentario, 1.55 Moderado).
   * @returns TDEE o Tasa Biológica en Kilocalorías exactas.
   */
  public static calculateKatchMcArdle(leanBodyMassKg: number, activityMultiplier: number): number {
    if (leanBodyMassKg <= 0 || activityMultiplier <= 0) return 0;
    
    // Fórmula Original Katch-McArdle: BMR = 370 + (21.6 * Lean Body Mass en kg)
    const bmr = 370 + (21.6 * leanBodyMassKg);
    const tdee = bmr * activityMultiplier;
    
    return Math.round(tdee);
  }
}

// ---------------------------------------------------------------------------
// 4. MOTOR NUTRICIONAL (ILP / Heurística Iterativa Base Diente de Sierra)
// ---------------------------------------------------------------------------
export class MinsaDietEngine {
  private baseVegetablePortions = 2.0; // Restricción Médica: Bloquear Fibra Inicial Mínima.
  private stepPortion = 0.5; // Pasos Clínicos: Alimento fraccionado a mitad como máximo práctico.
  private groups: ExchangeGroupConfig[];

  constructor(availableGroups: ExchangeGroupConfig[]) {
    this.groups = availableGroups;
  }

  /**
   * Resuelve el rompecabezas matemático acotando un error aceptable (<50 Kcal).
   */
  public calculateOptimalDistribution(targets: DietMacroTargets): DietEngineResult {
    // 1. Gramaje de Macro-Nutrientes de Diseño Inverso
    // Proteína y Carbos rinden ~4 kcal/g | Grasa rinde ~9 kcal/g 
    const tgtProtGrams = (targets.targetCalories * (targets.proteinPercent / 100)) / 4;
    const tgtFatGrams = (targets.targetCalories * (targets.fatPercent / 100)) / 9;
    const tgtCarbGrams = (targets.targetCalories * (targets.carbPercent / 100)) / 4;

    // Estado Interno (Estado Acumulado Local de nuestra Mochila Dinámica)
    const assignedPortionsMap = new Map<string, number>();
    this.groups.forEach(g => assignedPortionsMap.set(g.id, 0));

    const getCurrentMacros = () => {
      let currentKcal = 0, currentProt = 0, currentCarbs = 0, currentFat = 0;
      for (const [id, factor] of assignedPortionsMap.entries()) {
        const group = this.groups.find(g => g.id === id);
        if (group) {
          currentKcal += group.baseKcal * factor;
          currentProt += group.baseProtein * factor;
          currentCarbs += group.baseCarbs * factor;
          currentFat += group.baseFat * factor;
        }
      }
      return { currentKcal, currentProt, currentCarbs, currentFat };
    };

    // --------------------------------------------------------------------------------------
    // a) FASE OMEGA (Inyección Vital de Vegetales)
    // --------------------------------------------------------------------------------------
    const vegGroups = this.groups.filter(g => g.category === "VEGETABLE");
    if (vegGroups.length > 0) {
      // Repartimos equitativamente o asignamos en seco al primer grupo general
      assignedPortionsMap.set(vegGroups[0].id, this.baseVegetablePortions);
    }

    // --------------------------------------------------------------------------------------
    // b) FASE ESTRUCTURAL (Proteínas)
    // --------------------------------------------------------------------------------------
    const proteinGroups = this.groups.filter(g => g.category === "PROTEIN");
    let needsProtein = true;
    while (needsProtein && proteinGroups.length > 0) {
      needsProtein = false;
      for (const pGroup of proteinGroups) {
        const current = getCurrentMacros();
        // Validamos si un salto de +0.5 nos excede el objetivo proteico duradero
        // Indulgencia/Error Dinámico del 49% del step (Ej: 0.49 * Base) para no quedarse corto perpetuamente
        if (current.currentProt + (pGroup.baseProtein * this.stepPortion) <= tgtProtGrams + (pGroup.baseProtein * 0.49)) {
          const prev = assignedPortionsMap.get(pGroup.id) || 0;
          assignedPortionsMap.set(pGroup.id, prev + this.stepPortion);
          needsProtein = true; 
        }
      }
    }

    // --------------------------------------------------------------------------------------
    // c) FASE HORMONAL (Grasas)
    // --------------------------------------------------------------------------------------
    const fatGroups = this.groups.filter(g => g.category === "FAT");
    let needsFat = true;
    while (needsFat && fatGroups.length > 0) {
      needsFat = false;
      for (const fGroup of fatGroups) {
        const current = getCurrentMacros();
        if (current.currentFat + (fGroup.baseFat * this.stepPortion) <= tgtFatGrams + (fGroup.baseFat * 0.49)) {
          const prev = assignedPortionsMap.get(fGroup.id) || 0;
          assignedPortionsMap.set(fGroup.id, prev + this.stepPortion);
          needsFat = true; 
        }
      }
    }

    // --------------------------------------------------------------------------------------
    // d) FASE ENERGÉTICA (Carbohidratos Finales)
    // Usa Kcal remanentes como variable bloqueadora primaria en lugar de gramos.
    // --------------------------------------------------------------------------------------
    const carbGroups = this.groups.filter(g => g.category === "CARB");
    let needsCarbs = true;
    while (needsCarbs && carbGroups.length > 0) {
      needsCarbs = false;
      for (const cGroup of carbGroups) {
        const current = getCurrentMacros();
        // Anclamos fuertemente al objetivo de Calorías Kcal Maestras de Katch-McArdle
        if (current.currentKcal + (cGroup.baseKcal * this.stepPortion) <= targets.targetCalories + (cGroup.baseKcal * 0.49)) {
          const prev = assignedPortionsMap.get(cGroup.id) || 0;
          assignedPortionsMap.set(cGroup.id, prev + this.stepPortion);
          needsCarbs = true; 
        }
      }
    }

    // --------------------------------------------------------------------------------------
    // 5. CÁLCULO DE DELTAS Y SEÑALES AL ROUTER COMPATIBLE
    // --------------------------------------------------------------------------------------
    const finalState = getCurrentMacros();
    
    // Redondeo de Precisión Científica para evitar Float Artifacts en TS (0.000000001)
    const normalizeNum = (n: number) => Number(n.toFixed(2));
    
    const kcalDelta = Math.abs(finalState.currentKcal - targets.targetCalories);

    let finalStatus: DietEngineResult["successStatus"] = "FAILED";
    if (kcalDelta === 0) finalStatus = "EXACT";
    else if (kcalDelta <= 50) finalStatus = "ACCEPTABLE_DEVIATION";
    else finalStatus = "FAILED";

    const finalDistribution = Array.from(assignedPortionsMap.entries())
      .filter(([id, portions]) => portions > 0) // Limpiamos bloques no usados
      .map(([id, portions]) => {
        const gDef = this.groups.find(g => g.id === id);
        return {
          groupId: id,
          groupName: gDef?.name || "Grupo Indefinido",
          portions: normalizeNum(portions)
        };
      });

    return {
      distribution: finalDistribution,
      totals: {
        kcal: normalizeNum(finalState.currentKcal),
        protein: normalizeNum(finalState.currentProt),
        carbs: normalizeNum(finalState.currentCarbs),
        fat: normalizeNum(finalState.currentFat)
      },
      errorMargin: {
        kcalDelta: normalizeNum(finalState.currentKcal - targets.targetCalories),
        macrosDelta: {
          prot: normalizeNum(finalState.currentProt - tgtProtGrams),
          carb: normalizeNum(finalState.currentCarbs - tgtCarbGrams),
          fat: normalizeNum(finalState.currentFat - tgtFatGrams)
        }
      },
      successStatus: finalStatus
    };
  }
}
