import { Paciente, Alimento, PlatoTipico, ItemComida, PlantillaDieta } from "../types";

/**
 * REGLA A: Candado de Hipertrofia
 * Calcula el requerimiento proteico basado en el objetivo y la composición corporal.
 */
export const calculateProteinRequirement = (paciente: Paciente): { min: number, max: number } | null => {
  const dc = paciente.datos_clinicos;
  const objetivo = dc?.anamnesis?.objetivos || "";
  
  if (objetivo === 'Ganancia Muscular' || objetivo === 'Aumento de Masa Magra') {
    // Intentar obtener masa muscular kg de la última evaluación
    const ultimaEval = dc?.evaluaciones?.[0];
    const masaMuscular = ultimaEval?.antropometria_general?.masa_muscular_kg || 
                        (paciente as any)?.citas?.[0]?.evolucion?.masaMuscularKg ||
                        (paciente as any)?.citas?.[0]?.evolucion?.pesoKg || 0;
    
    if (masaMuscular > 0) {
      return {
        min: Math.round(masaMuscular * 2.0),
        max: Math.round(masaMuscular * 2.5)
      };
    }
  }
  return null;
};

/**
 * REGLA B: Candado de Patología Metabólica
 * Valida si una plantilla es apta para la condición del paciente.
 */
export const validateDietTemplate = (paciente: Paciente, plantilla: PlantillaDieta): { status: 'ALLOWED' | 'BLOCKED', alert?: string } => {
  const dc = paciente.datos_clinicos;
  const condiciones = dc?.anamnesis?.clinica?.condiciones_medicas || "";
  const bioquimica = dc?.anamnesis?.alimentacion?.bioquimica || "";
  
  const tieneResistenciaInsulina = condiciones.includes('Resistencia a la Insulina') || 
                                  bioquimica.includes('HOMA-IR elevado');
  
  if (tieneResistenciaInsulina) {
    const esAltaEnCarbs = plantilla.nombre.toLowerCase().includes('alta en carbohidratos') || 
                          plantilla.nombre.toLowerCase().includes('estándar') ||
                          plantilla.descripcion.toLowerCase().includes('estándar');
                          
    if (esAltaEnCarbs) {
      return {
        status: 'BLOCKED',
        alert: '⚠️ Alerta Clínica: Paciente con Resistencia a la Insulina. Se requiere plantilla de bajo índice glucémico / Low-Carb.'
      };
    }
  }
  
  return { status: 'ALLOWED' };
};

/**
 * REGLA C: Candado de Alergias Férreas (Lactosa)
 * Filtra ítems que contengan lácteos para pacientes intolerantes.
 */
export const filterLactoseItems = (paciente: Paciente, items: ItemComida[]): ItemComida[] => {
  const dc = paciente.datos_clinicos;
  const alergias = dc?.anamnesis?.clinica?.alergias || "";
  const intolerante = alergias.toLowerCase().includes('lactosa');
  
  if (!intolerante) return items;
  
  return items.filter(item => {
    // Si es un alimento individual
    if (item.tipo === 'alimento') {
      const alimento = item.item as Alimento;
      return alimento.categoria !== 'LACTEOS';
    }
    
    // Si es un plato armado (complejo, requiere revisión de nombre por ahora)
    if (item.tipo === 'plato') {
      const plato = item.item as PlatoTipico;
      const nombreLower = plato.nombre.toLowerCase();
      const ingredientesLower = (plato.ingredientes || "").toLowerCase();
      
      const contieneLacteo = nombreLower.includes('leche') || 
                             nombreLower.includes('queso') || 
                             nombreLower.includes('yogur') ||
                             ingredientesLower.includes('leche') ||
                             ingredientesLower.includes('queso') ||
                             ingredientesLower.includes('yogur');
                             
      return !contieneLacteo;
    }
    
    return true;
  });
};
