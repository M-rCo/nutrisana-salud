import {
  Paciente, PlantillaDieta, Usuario, Cita, PlatoTipico
} from "../types";
import { mockPatientsData } from "./mockPatientsData";

// ==== 0. Tabla: usuarios_mock (AUTENTICACIÓN) ====
// Explicación: Los usuarios que pueden hacer "Login" en la aplicación.
export const usuarios_mock: Usuario[] = [
  { id: "usr-admin", nombre: "Dr. Administrador", email: "admin@nutrisana.pe", rol: "ADMIN" },
  { id: "usr-nutri1", nombre: "Lic. Margarita", email: "margarita@email.com", rol: "NUTRICIONISTA" },
  { id: "usr-nutri2", nombre: "Lic. Flor", email: "flor@email.com", rol: "NUTRICIONISTA" },
  { id: "usr-nutri3", nombre: "Lic. Ximena", email: "ximena@email.com", rol: "NUTRICIONISTA" },
  { id: "usr-nutri4", nombre: "Lic. Jessica", email: "jessica@email.com", rol: "NUTRICIONISTA" }
];

// 1. Tabla: alimentos_base
// Contiene la información nutricional por cada 100 gramos de alimento.
// Explicación para estudiante: Usamos 'export' para poder importar estas variables en otras partes de nuestra aplicación (como nuestros componentes visuales).

// 1. Tabla: alimentos_base
// Contiene la información nutricional por cada 100 gramos de alimento.
// Explicación: Es un Array (lista) de Objetos. Cada objeto representa un ingrediente y sus valores nutricionales.
export const alimentos_base = [
  { id: "a1", nombre: "Papa Amarilla",    categoria: "Carbohidrato",          kcal_100g: 97,  proteinas_100g: 2.1,  carbs_100g: 22.3, grasas_100g: 0.1, fibra_100g: 2.2  },
  { id: "a2", nombre: "Quinua",           categoria: "Carbohidrato/Proteína", kcal_100g: 368, proteinas_100g: 14.1, carbs_100g: 64.2, grasas_100g: 6.1, fibra_100g: 7.0  },
  { id: "a3", nombre: "Pescado Bonito",   categoria: "Proteína",             kcal_100g: 138, proteinas_100g: 24.5, carbs_100g: 0,    grasas_100g: 4.5, fibra_100g: 0.0  },
  { id: "a4", nombre: "Pechuga de Pollo", categoria: "Proteína",             kcal_100g: 165, proteinas_100g: 31,   carbs_100g: 0,    grasas_100g: 3.6, fibra_100g: 0.0  },
  { id: "a5", nombre: "Camote",           categoria: "Carbohidrato",          kcal_100g: 86,  proteinas_100g: 1.6,  carbs_100g: 20.1, grasas_100g: 0.1, fibra_100g: 3.0  },
  { id: "a6", nombre: "Arroz Blanco",     categoria: "Carbohidrato",          kcal_100g: 130, proteinas_100g: 2.7,  carbs_100g: 28.2, grasas_100g: 0.3, fibra_100g: 0.4  },
  { id: "a7", nombre: "Ají Amarillo",     categoria: "Vegetal",              kcal_100g: 39,  proteinas_100g: 0.9,  carbs_100g: 8.8,  grasas_100g: 0.4, fibra_100g: 1.5  },
  { id: "a8", nombre: "Lentejitas",       categoria: "Menestra",             kcal_100g: 116, proteinas_100g: 9,    carbs_100g: 20,   grasas_100g: 0.4, fibra_100g: 7.9  },
];

// 2. Tabla: medidas_caseras
// Nos ayuda a convertir "una taza" o "una unidad" en gramos reales para poder calcular las calorías.
// Explicación: Vinculamos cada medida a un 'id_alimento' para saber a qué ingrediente pertenece y por cuántos gramos hay que multiplicar.
export const medidas_caseras = [
  { id: "m1", id_alimento: "a1", unidad: "1 unidad mediana", equivalencia_gramos: 150 },
  { id: "m2", id_alimento: "a2", unidad: "1 taza cocida", equivalencia_gramos: 185 },
  { id: "m3", id_alimento: "a3", unidad: "1 filete mediano", equivalencia_gramos: 120 },
  { id: "m4", id_alimento: "a4", unidad: "1 presa mediana", equivalencia_gramos: 150 },
  { id: "m5", id_alimento: "a5", unidad: "1 unidad mediana", equivalencia_gramos: 130 },
  { id: "m6", id_alimento: "a6", unidad: "1 porción cucharón", equivalencia_gramos: 100 },
  { id: "m7", id_alimento: "a7", unidad: "1 unidad", equivalencia_gramos: 30 },
  { id: "m8", id_alimento: "a8", unidad: "1 cucharón", equivalencia_gramos: 80 },
  // Unidades genéricas en gramos para mayor flexibilidad (ejemplo: si el nutricionista prescribe exactamente "100 gramos")
  { id: "m9", id_alimento: "a1", unidad: "100 gramos", equivalencia_gramos: 100 },
  { id: "m10", id_alimento: "a2", unidad: "100 gramos", equivalencia_gramos: 100 },
  { id: "m11", id_alimento: "a3", unidad: "100 gramos", equivalencia_gramos: 100 },
  { id: "m12", id_alimento: "a4", unidad: "100 gramos", equivalencia_gramos: 100 },
  { id: "m13", id_alimento: "a5", unidad: "100 gramos", equivalencia_gramos: 100 },
  { id: "m14", id_alimento: "a6", unidad: "100 gramos", equivalencia_gramos: 100 },
  { id: "m15", id_alimento: "a7", unidad: "100 gramos", equivalencia_gramos: 100 },
  { id: "m16", id_alimento: "a8", unidad: "100 gramos", equivalencia_gramos: 100 },
];

// 3. Tabla: platos_tipicos
// Estos son platos pre-armados, útiles para que el nutricionista agregue rápido una comida.
// Explicación: En lugar de calcular ingrediente por ingrediente, ya damos los macros totales de la receta completa.
export const platos_tipicos: PlatoTipico[] = [];

// 4. Tabla: pacientes_mock
// Simula la base de datos de pacientes de la clínica
// Explicación: Importante para probar la "Tabla de Pacientes" y las pestañas del "Expediente".
export const pacientes_mock: Paciente[] = [
  ...mockPatientsData
];

// 5. Tabla: plantillas_dietas
// Planificaciones completas de ejemplo para asignarlas rápidamente a un paciente.
// Explicación: Utilizamos referencias a nuestros "alimentos_base" (Papa, Pollo, Quinua) con cantidades predefinidas.
export const plantillas_dietas: PlantillaDieta[] = [];

// === NUEVO: BASE DE DATOS Falsa de Citas (Fase 6) ===
// Explicación: Agregamos algunas citas para distintos pacientes y nutricionistas de prueba.
export const citas_mock: Cita[] = [
  {
    id: "cit-001",
    paciente_nombre: "Carlos Mendoza",
    fecha: "2023-11-05",
    hora: "09:00 AM",
    tipo_cita: "Control",
    nutricionista_asignado: "Lic. Margarita"
  },
  {
    id: "cit-002",
    paciente_nombre: "Lucía Fernández",
    fecha: "2023-11-05",
    hora: "10:30 AM",
    tipo_cita: "Primera Vez",
    nutricionista_asignado: "Lic. Flor"
  },
  {
    id: "cit-003",
    paciente_nombre: "Roberto Quispe",
    fecha: "2023-11-06",
    hora: "03:00 PM",
    tipo_cita: "Control",
    nutricionista_asignado: "Lic. Ximena"
  },
  {
    id: "cit-004",
    paciente_nombre: "María Sánchez",
    fecha: "2023-11-06",
    hora: "04:30 PM",
    tipo_cita: "Primera Vez",
    nutricionista_asignado: "Lic. Jessica"
  }
];
