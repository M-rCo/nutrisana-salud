// Definición de Tipos para TypeScript
// Explicación: Los "Types" o "Interfaces" son como moldes o plantillas que le dicen a JavaScript qué forma tienen nuestros datos.
// Esto ayuda a evitar errores (como escribir 'nombresita' en lugar de 'nombre').

export interface Alimento {
  id: string;
  nombre: string;
  categoria: string;
  kcal_100g:     number;
  proteinas_100g: number;
  carbs_100g:    number;
  grasas_100g:   number;
  fibra_100g:    number; // g de fibra alimentaria por 100g — clave para saciedad en déficit
}

export interface MedidaCasera {
  id: string;
  id_alimento: string;
  unidad: string;
  equivalencia_gramos: number;
}

export interface PlatoTipico {
  id: string;
  nombre: string;
  ingredientes: string;
  macros_totales: {
    kcal:      number;
    proteinas: number;
    carbs:     number;
    grasas:    number;
    fibra?:    number; // opcional — platos legacy sin dato de fibra no fallan
  };
}

// Este tipo representa un elemento que el nutricionista ya ha agregado al plan del paciente.
// Explicación: Cuando agregamos un alimento a la tabla de 'Desayuno', necesitamos generar un 'id_unico'
// en caso de que el usuario agregue "Papa Amarilla" dos veces, la computadora necesita diferenciarlos.
export interface ItemComida {
  id_unico: string;          // Para distinguir elementos repetidos
  tipo: 'alimento' | 'plato'; // Saber si es un ingrediente suelto o un plato armado
  item: Alimento | PlatoTipico; // La información del alimento o plato
  cantidad_gramos: number;   // La cantidad final calculada en gramos
  medida_seleccionada?: MedidaCasera; // La unidad que eligió el nutricionista (ej: "1 taza")
}

// Interfaz para la Plantilla de Dieta predefinida
export interface PlantillaDieta {
  id: string;
  nombre: string;
  descripcion: string;
  items_desayuno: ItemComida[];
  items_almuerzo: ItemComida[];
  items_cena: ItemComida[];
}

// ==== NUEVOS TIPOS PARA AUTENTICACIÓN Y ROLES (Fase 4) ====
export type RolUsuario = "ADMIN" | "NUTRICIONISTA";

export interface Usuario {
  id: string;
  nombre: string;
  email: string;
  rol: RolUsuario;
}

// NUEVOS TIPOS PARA EL MÓDULO DE PACIENTES
// Explicación: Declaramos qué información exacta contiene el expediente de un paciente.

export interface MetricasPaciente {
  peso_kg: number;
  talla_cm: number;
  masa_muscular_kg: number;
  grasa_corporal_porcentaje: number;
  grasa_visceral: number;
  tasa_metabolica_basal: number;
}

export interface PreferenciasAlimentarias {
  lactosa: string; // ej: "Sí", "No", "Tolerancia Leve"
  vegetariano: string; // ej: "Sí", "No", "Ovo-lacto"
  alergias: string; // ej: "Mariscos, Maní", "Ninguna"
}

export interface EvaluacionAntropometrica {
  id: string;
  fecha: string;
  modalidad: "Virtual" | "Presencial";
  antropometria_general: {
    peso_kg: number;
    estatura_cm: number;
    tasa_metabolica_basal?: number | null;
    [key: string]: any; 
  };
  [key: string]: any;
}

export interface DatosClinicos {
  generales?: {
    sexo?: string;
    dni?: string;
    celular?: string;
    fecha_nacimiento?: string;
    tipo_consulta?: string;
    local?: string;
    fecha_evaluacion?: string;
    [key: string]: any;
  };
  anamnesis?: {
    objetivos?: string;
    habitos?: {
      actividad?: string;
      objetivo?: string;
      sueno?: string;
      agua?: string;
      tabaco?: string;
      alcohol?: string;
      [key: string]: any;
    };
    clinica?: {
      condiciones_medicas?: string;
      farmacos?: string;
      suplementos?: string;
      alergias?: string;
      [key: string]: any;
    };
    metabolico?: {
      ritmo_digestivo?: string;
      sintomas_gastrointestinales?: string[];
      patron_ansiedad?: string;
      frecuencia_comidas?: string;
      [key: string]: any;
    };
    alimentacion?: {
      alimentos_etiquetas?: string[];
      aversiones?: string[];
      otros_textos_libre?: any;
      [key: string]: any;
    };
    aversiones?: {
      aversiones_etiquetas?: string[];
      otros_textos_libre?: any;
      [key: string]: any;
    };
    [key: string]: any;
  };
  evaluaciones?: EvaluacionAntropometrica[];
  antropometria?: {
    antropometria_general?: any;
    biometria_inbody?: any;
    detalles_tanita?: any;
    [key: string]: any;
  };
}

import { Prisma } from '@prisma/client';

// TIPO PROFUNDO RELACIONAL DE PRISMA (Sustituye a la antigua interfaz)
export type Paciente = Prisma.PacienteGetPayload<{
  include: {
    anamnesis: true;
    nutricionista: {
      select: { id: true; nombre: true; email: true; rol: true };
    };
    citas: {
      include: {
        evolucion: true;
      };
    };
  };
}> & {
  // Aliases legacy temporales de salvaguarda mientras se termina de limpiar las vistas viejas
  edad?: number;
  nutricionista_asignado?: string;
  estado?: string;
  datos_clinicos?: DatosClinicos;
  efcaRespuesta?: any;
  documentos?: any[];
};

// ==== NUEVOS TIPOS PARA AGENDA (Fase 6) ====
// Explicación: Definimos las propiedades de una cita agendada.
export interface Cita {
  id: string;
  paciente_id?: string; // Fase 11.2: ID del expediente vinculado
  paciente_nombre: string;
  fecha: string;
  hora: string;
  tipo_cita: "Control" | "Primera Vez";
  nutricionista_asignado: string;
  sede?: string; // Fase 11.1: Local físico o Virtual
}

export interface EjercicioAsignadoIA {
  ejercicioId?: string;
  nombre: string;
  series: number | string;
  reps: number | string;
  notasFisioterapeuta?: string;
}
