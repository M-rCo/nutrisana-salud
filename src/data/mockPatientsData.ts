import { Paciente } from "../types";

export const mockPatientsData: any[] = [
  {
    id: "sofia-c-diaz",
    nombre: "Sofía Castro Díaz",
    edad: 32,
    ultima_cita: "2026-06-15",
    nutricionista_asignado: "Lic. Margarita",
    estado: "Activo",
    datos_clinicos: {
      generales: { sexo: "Femenino", fecha_evaluacion: "2026-06-15" },
      anamnesis: {
        objetivos: "Pérdida de Peso",
        habitos: { actividad: "Sedentario", sueno: "6-8h", agua: "1-2L", ritmo_evacuatorio: "Lento/Estreñimiento" },
        clinica: { condiciones_medicas: "Ninguna", farmacos: "Ninguno", suplementos: "Ninguno", alergias: "Lactosa" },
        alimentacion: { 
          alimentos_etiquetas: ["Pollo", "Pescado", "Huevos", "Arroz", "Papa", "Lechuga", "Tomate", "Manzana", "Palta"],
          aversiones: ["Brócoli", "Coliflor", "Lentejas"],
          trampas: ["Chocolates", "Pizza"],
          no_consume: "Lácteos y derivados. No consume Frituras.",
          bioquimica: "Normal"
        },
        lifestyle: {
          ritmo_intestinal: "Lento / Estreñimiento",
          ansiedad: "Dulces de noche",
          consumo_agua: "1.5 Litros",
          sueno: "6-7 horas",
          fase_hormonal: "Menstruando (Día 3)"
        }
      },
      evaluaciones: [
        { id: "sofia-6", fecha: "2026-06-15", modalidad: "Virtual", antropometria_general: { peso_kg: 71.5, estatura_cm: 162, cintura_cm: 81, cadera_cm: 98, medida_abdomen: 89, medida_cuello: 34, medida_busto_espalda: 99, masa_muscular_kg: null, porcentaje_grasa_total: null, tasa_metabolica_basal: null } },
        { id: "sofia-5", fecha: "2026-05-15", modalidad: "Virtual", antropometria_general: { peso_kg: 74.0, estatura_cm: 162, cintura_cm: 85, cadera_cm: 101, medida_abdomen: 93, medida_cuello: 34, medida_busto_espalda: 101, masa_muscular_kg: null, porcentaje_grasa_total: null, tasa_metabolica_basal: null } },
        { id: "sofia-4", fecha: "2026-04-15", modalidad: "Virtual", antropometria_general: { peso_kg: 76.5, estatura_cm: 162, cintura_cm: 89, cadera_cm: 104, medida_abdomen: 96, medida_cuello: 35, medida_busto_espalda: 103, masa_muscular_kg: null, porcentaje_grasa_total: null, tasa_metabolica_basal: null } },
        { id: "sofia-3", fecha: "2026-03-15", modalidad: "Virtual", antropometria_general: { peso_kg: 77.0, estatura_cm: 162, cintura_cm: 91, cadera_cm: 106, medida_abdomen: 98, medida_cuello: 35, medida_busto_espalda: 104, masa_muscular_kg: null, porcentaje_grasa_total: null, tasa_metabolica_basal: null } },
        { id: "sofia-2", fecha: "2026-02-15", modalidad: "Virtual", antropometria_general: { peso_kg: 79.5, estatura_cm: 162, cintura_cm: 94, cadera_cm: 109, medida_abdomen: 101, medida_cuello: 36, medida_busto_espalda: 106, masa_muscular_kg: null, porcentaje_grasa_total: null, tasa_metabolica_basal: null } },
        { id: "sofia-1", fecha: "2026-01-15", modalidad: "Virtual", antropometria_general: { peso_kg: 82.0, estatura_cm: 162, cintura_cm: 98, cadera_cm: 112, medida_abdomen: 105, medida_cuello: 36, medida_busto_espalda: 108, masa_muscular_kg: null, porcentaje_grasa_total: null, tasa_metabolica_basal: null } }
      ]
    }
  },
  {
    id: "carmen-rosa-v",
    nombre: "Carmen Rosa Vilca",
    edad: 50,
    ultima_cita: "2026-06-20",
    nutricionista_asignado: "Lic. Margarita",
    estado: "Activo",
    datos_clinicos: {
      generales: { sexo: "Femenino", fecha_evaluacion: "2026-06-20" },
      anamnesis: {
        objetivos: "Patología Clínica",
        habitos: { actividad: "Ligero" },
        clinica: { condiciones_medicas: "Resistencia a la Insulina, Menopausia", farmacos: "Metformina", suplementos: "Ninguno", alergias: "Ninguna" },
        alimentacion: { 
          alimentos_etiquetas: ["Pavo", "Pescado", "Quinoa", "Avena", "Espinaca", "Arándanos"],
          aversiones: ["Cerdo", "Vísceras", "Grasas saturadas"],
          trampas: ["Pan dulce", "Mermelada"],
          no_consume: "Azúcares refinados, Leche entera.",
          bioquimica: "HOMA-IR elevado"
        },
        lifestyle: {
          ritmo_intestinal: "Normal",
          ansiedad: "Dulces (tarde)",
          consumo_agua: "2 Litros",
          sueno: "7-8 horas",
          fase_hormonal: "Menopausia"
        }
      },
      evaluaciones: [
        { id: "carmen-6", fecha: "2026-06-20", modalidad: "Presencial", antropometria_general: { peso_kg: 67.5, estatura_cm: 155, cintura_cm: 82, cadera_cm: 99, medida_abdomen: 88, medida_cuello: 35, medida_busto_espalda: 102, porcentaje_grasa_total: 33.5, porcentaje_musculo: 42.0, grasa_visceral: 8 }, detalles_tanita: { masa_osea: 2.2, edad_metabolica: 52, segmental_tronco: 19.5, segmental_brazo_der: 1.8, segmental_brazo_izq: 1.7, segmental_pierna_der: 6.2, segmental_pierna_izq: 6.1 } },
        { id: "carmen-5", fecha: "2026-05-20", modalidad: "Presencial", antropometria_general: { peso_kg: 69.0, estatura_cm: 155, cintura_cm: 85, cadera_cm: 102, medida_abdomen: 91, medida_cuello: 35, medida_busto_espalda: 102, porcentaje_grasa_total: 35.0, porcentaje_musculo: 41.8, grasa_visceral: 9 }, detalles_tanita: { masa_osea: 2.2, edad_metabolica: 55, segmental_tronco: 20.0, segmental_brazo_der: 1.9, segmental_brazo_izq: 1.8, segmental_pierna_der: 6.4, segmental_pierna_izq: 6.3 } },
        { id: "carmen-4", fecha: "2026-04-20", modalidad: "Presencial", antropometria_general: { peso_kg: 73.5, estatura_cm: 155, cintura_cm: 92, cadera_cm: 107, medida_abdomen: 98, medida_cuello: 35, medida_busto_espalda: 102, porcentaje_grasa_total: 38.5, porcentaje_musculo: 41.0, grasa_visceral: 11 }, detalles_tanita: { masa_osea: 2.1, edad_metabolica: 61, segmental_tronco: 21.5, segmental_brazo_der: 2.1, segmental_brazo_izq: 2.0, segmental_pierna_der: 6.6, segmental_pierna_izq: 6.5 } },
        { id: "carmen-3", fecha: "2026-03-20", modalidad: "Presencial", antropometria_general: { peso_kg: 71.5, estatura_cm: 155, cintura_cm: 89, cadera_cm: 105, medida_abdomen: 95, medida_cuello: 35, medida_busto_espalda: 102, porcentaje_grasa_total: 37.0, porcentaje_musculo: 41.5, grasa_visceral: 10 }, detalles_tanita: { masa_osea: 2.2, edad_metabolica: 59, segmental_tronco: 21.0, segmental_brazo_der: 2.0, segmental_brazo_izq: 1.9, segmental_pierna_der: 6.5, segmental_pierna_izq: 6.4 } },
        { id: "carmen-2", fecha: "2026-02-20", modalidad: "Presencial", antropometria_general: { peso_kg: 73.0, estatura_cm: 155, cintura_cm: 92, cadera_cm: 108, medida_abdomen: 98, medida_cuello: 35, medida_busto_espalda: 102, porcentaje_grasa_total: 39.5, porcentaje_musculo: 41.2, grasa_visceral: 11 }, detalles_tanita: { masa_osea: 2.1, edad_metabolica: 62, segmental_tronco: 21.8, segmental_brazo_der: 2.1, segmental_brazo_izq: 2.0, segmental_pierna_der: 6.7, segmental_pierna_izq: 6.6 } },
        { id: "carmen-1", fecha: "2026-01-20", modalidad: "Presencial", antropometria_general: { peso_kg: 75.0, estatura_cm: 155, cintura_cm: 95, cadera_cm: 110, medida_abdomen: 102, medida_cuello: 35, medida_busto_espalda: 102, porcentaje_grasa_total: 41.5, porcentaje_musculo: 41.0, grasa_visceral: 12 }, detalles_tanita: { masa_osea: 2.1, edad_metabolica: 65, segmental_tronco: 22.5, segmental_brazo_der: 2.2, segmental_brazo_izq: 2.1, segmental_pierna_der: 6.9, segmental_pierna_izq: 6.8 } }
      ]
    }
  },
  {
    id: "mateo-salazar-r",
    nombre: "Mateo Salazar",
    edad: 26,
    ultima_cita: "2026-06-25",
    nutricionista_asignado: "Lic. Margarita",
    estado: "Activo",
    datos_clinicos: {
      generales: { sexo: "Masculino", fecha_evaluacion: "2026-06-25" },
      anamnesis: {
        objetivos: "Ganancia Muscular",
        habitos: { actividad: "Intensa" },
        clinica: { condiciones_medicas: "Ninguna", farmacos: "Ninguno", suplementos: "Whey Protein, Creatina", alergias: "Ninguna" },
        alimentacion: { 
          alimentos_etiquetas: ["Pollo", "Carne", "Huevos", "Arroz", "Mantequilla de Maní"],
          aversiones: ["Coliflor", "Cebolla", "Lentejas"],
          trampas: ["Sushis con salsas dulce", "Pizza", "Hamburguesas"],
          no_consume: "Cebolla, Coliflor.",
          bioquimica: "Excelente"
        },
        lifestyle: {
          ritmo_intestinal: "Normal",
          ansiedad: "Controlada",
          consumo_agua: "3 Litros",
          sueno: "8 horas"
        }
      },
      evaluaciones: [
        { id: "mateo-6", fecha: "2026-06-25", modalidad: "Presencial", antropometria_general: { peso_kg: 77.0, estatura_cm: 178, cintura_cm: 82, cadera_cm: 103, medida_abdomen: 83, medida_cuello: 39, medida_busto_espalda: 118, porcentaje_grasa_total: 15.5, porcentaje_musculo: 40.0, porcentaje_agua_total: 62.0 }, biometria_inbody: { masa_magra_tronco: 32.5, masa_magra_brazo_der: 4.1, masa_magra_brazo_izq: 4.0, masa_magra_pierna_der: 12.8, masa_magra_pierna_izq: 12.7, pct_tronco: 118, pct_brazo_der: 116, pct_brazo_izq: 114, pct_pierna_der: 115, pct_pierna_izq: 113 } },
        { id: "mateo-5", fecha: "2026-05-25", modalidad: "Presencial", antropometria_general: { peso_kg: 75.0, estatura_cm: 178, cintura_cm: 81, cadera_cm: 101, medida_abdomen: 82, medida_cuello: 39, medida_busto_espalda: 115, porcentaje_grasa_total: 16.0, porcentaje_musculo: 38.0, porcentaje_agua_total: 61.0 }, biometria_inbody: { masa_magra_tronco: 31.0, masa_magra_brazo_der: 3.9, masa_magra_brazo_izq: 3.8, masa_magra_pierna_der: 12.2, masa_magra_pierna_izq: 12.1, pct_tronco: 114, pct_brazo_der: 112, pct_brazo_izq: 110, pct_pierna_der: 111, pct_pierna_izq: 109 } },
        { id: "mateo-4", fecha: "2026-04-25", modalidad: "Presencial", antropometria_general: { peso_kg: 73.0, estatura_cm: 178, cintura_cm: 80, cadera_cm: 99, medida_abdomen: 82, medida_cuello: 39, medida_busto_espalda: 112, porcentaje_grasa_total: 16.5, porcentaje_musculo: 36.0, porcentaje_agua_total: 60.0 }, biometria_inbody: { masa_magra_tronco: 29.5, masa_magra_brazo_der: 3.7, masa_magra_brazo_izq: 3.6, masa_magra_pierna_der: 11.8, masa_magra_pierna_izq: 11.7, pct_tronco: 109, pct_brazo_der: 108, pct_brazo_izq: 106, pct_pierna_der: 106, pct_pierna_izq: 104 } },
        { id: "mateo-3", fecha: "2026-03-25", modalidad: "Presencial", antropometria_general: { peso_kg: 71.0, estatura_cm: 178, cintura_cm: 79, cadera_cm: 97, medida_abdomen: 81, medida_cuello: 39, medida_busto_espalda: 109, porcentaje_grasa_total: 17.0, porcentaje_musculo: 34.0, porcentaje_agua_total: 59.0 }, biometria_inbody: { masa_magra_tronco: 28.0, masa_magra_brazo_der: 3.5, masa_magra_brazo_izq: 3.4, masa_magra_pierna_der: 11.3, masa_magra_pierna_izq: 11.2, pct_tronco: 104, pct_brazo_der: 102, pct_brazo_izq: 100, pct_pierna_der: 100, pct_pierna_izq: 98 } },
        { id: "mateo-2", fecha: "2026-02-25", modalidad: "Presencial", antropometria_general: { peso_kg: 69.5, estatura_cm: 178, cintura_cm: 78, cadera_cm: 96, medida_abdomen: 80, medida_cuello: 39, medida_busto_espalda: 107, porcentaje_grasa_total: 17.5, porcentaje_musculo: 32.5, porcentaje_agua_total: 58.5 }, biometria_inbody: { masa_magra_tronco: 27.0, masa_magra_brazo_der: 3.3, masa_magra_brazo_izq: 3.2, masa_magra_pierna_der: 10.9, masa_magra_pierna_izq: 10.8, pct_tronco: 99, pct_brazo_der: 98, pct_brazo_izq: 96, pct_pierna_der: 96, pct_pierna_izq: 94 } },
        { id: "mateo-1", fecha: "2026-01-25", modalidad: "Presencial", antropometria_general: { peso_kg: 68.0, estatura_cm: 178, cintura_cm: 78, cadera_cm: 95, medida_abdomen: 80, medida_cuello: 39, medida_busto_espalda: 105, porcentaje_grasa_total: 18.0, porcentaje_musculo: 31.0, porcentaje_agua_total: 58.0 }, biometria_inbody: { masa_magra_tronco: 26.0, masa_magra_brazo_der: 3.2, masa_magra_brazo_izq: 3.1, masa_magra_pierna_der: 10.5, masa_magra_pierna_izq: 10.4, pct_tronco: 95, pct_brazo_der: 94, pct_brazo_izq: 92, pct_pierna_der: 92, pct_pierna_izq: 90 } }
      ]
    }
  },
  {
    id: "jorge-salas",
    nombre: "Jorge Salas",
    edad: 35,
    ultima_cita: "2026-06-10",
    nutricionista_asignado: "Lic. Margarita",
    estado: "Activo",
    datos_clinicos: {
      generales: { sexo: "Masculino", fecha_evaluacion: "2026-06-10" },
      anamnesis: {
        objetivos: "Reducción de Porcentaje de Grasa",
        habitos: { actividad: "Sedentario", ritmo_evacuatorio: "Normal" },
        clinica: { condiciones_medicas: "Falso Flaco", alergias: "Ninguna" },
        alimentacion: { 
          alimentos_etiquetas: ["Arroz", "Fideos", "Pan", "Huevo", "Pollo", "Queso"],
          aversiones: ["Verduras cocidas", "Pescado"],
          trampas: ["Pizza", "Cerveza"],
          lifestyle: { ansiedad: "Salados de noche", ritmo_intestinal: "Normal" }
        }
      },
      evaluaciones: [
        { id: "jorge-6", fecha: "2026-06-10", modalidad: "Virtual", antropometria_general: { peso_kg: 72.5, estatura_cm: 175, cintura_cm: 84, cadera_cm: 96, medida_abdomen: 87, medida_cuello: 37, medida_busto_espalda: 104, porcentaje_grasa_total: null } },
        { id: "jorge-5", fecha: "2026-05-10", modalidad: "Virtual", antropometria_general: { peso_kg: 72.0, estatura_cm: 175, cintura_cm: 86, cadera_cm: 96, medida_abdomen: 89, medida_cuello: 37, medida_busto_espalda: 103, porcentaje_grasa_total: null } },
        { id: "jorge-4", fecha: "2026-04-10", modalidad: "Virtual", antropometria_general: { peso_kg: 71.5, estatura_cm: 175, cintura_cm: 89, cadera_cm: 97, medida_abdomen: 92, medida_cuello: 37, medida_busto_espalda: 102, porcentaje_grasa_total: null } },
        { id: "jorge-3", fecha: "2026-03-10", modalidad: "Virtual", antropometria_general: { peso_kg: 71.5, estatura_cm: 175, cintura_cm: 92, cadera_cm: 98, medida_abdomen: 95, medida_cuello: 37, medida_busto_espalda: 103, porcentaje_grasa_total: null } },
        { id: "jorge-2", fecha: "2026-02-10", modalidad: "Virtual", antropometria_general: { peso_kg: 72.0, estatura_cm: 175, cintura_cm: 95, cadera_cm: 99, medida_abdomen: 98, medida_cuello: 37, medida_busto_espalda: 104, porcentaje_grasa_total: null } },
        { id: "jorge-1", fecha: "2026-01-10", modalidad: "Virtual", antropometria_general: { peso_kg: 72.5, estatura_cm: 175, cintura_cm: 98, cadera_cm: 100, medida_abdomen: 102, medida_cuello: 37, medida_busto_espalda: 105, porcentaje_grasa_total: null } }
      ]
    }
  },
  {
    id: "teresa-valverde",
    nombre: "Teresa Valverde",
    edad: 42,
    ultima_cita: "2026-06-30",
    nutricionista_asignado: "Lic. Margarita",
    estado: "Activo",
    datos_clinicos: {
      generales: { sexo: "Femenino", fecha_evaluacion: "2026-06-30" },
      anamnesis: {
        objetivos: "Pérdida de Peso",
        clinica: { condiciones_medicas: "Pre-diabetes, Hipertensión", farmacos: "Losartán", alergias: "Mariscos" },
        alimentacion: { 
          alimentos_etiquetas: ["Arroz", "Papa", "Pastas", "Pollo", "Res", "Pan", "Dulces"],
          aversiones: ["Ensaladas crudas", "Menestras"],
          trampas: ["Hamburguesas", "Gaseosas", "Helado"],
          lifestyle: { ansiedad: "Dulces todo el día", ritmo_intestinal: "Lento" }
        }
      },
      evaluaciones: [
        { id: "teresa-6", fecha: "2026-06-30", modalidad: "Virtual", antropometria_general: { peso_kg: 115.5, estatura_cm: 158, cintura_cm: 122, cadera_cm: 126, medida_abdomen: 124, medida_cuello: 42, medida_busto_espalda: 109, porcentaje_grasa_total: null } },
        { id: "teresa-5", fecha: "2026-05-30", modalidad: "Virtual", antropometria_general: { peso_kg: 118.0, estatura_cm: 158, cintura_cm: 126, cadera_cm: 130, medida_abdomen: 128, medida_cuello: 43, medida_busto_espalda: 112, porcentaje_grasa_total: null } },
        { id: "teresa-4", fecha: "2026-04-30", modalidad: "Virtual", antropometria_general: { peso_kg: 121.0, estatura_cm: 158, cintura_cm: 130, cadera_cm: 135, medida_abdomen: 132, medida_cuello: 44, medida_busto_espalda: 115, porcentaje_grasa_total: null } },
        { id: "teresa-3", fecha: "2026-03-30", modalidad: "Virtual", antropometria_general: { peso_kg: 125.5, estatura_cm: 158, cintura_cm: 135, cadera_cm: 140, medida_abdomen: 137, medida_cuello: 45, medida_busto_espalda: 120, porcentaje_grasa_total: null } },
        { id: "teresa-2", fecha: "2026-02-30", modalidad: "Virtual", antropometria_general: { peso_kg: 130.0, estatura_cm: 158, cintura_cm: 140, cadera_cm: 145, medida_abdomen: 142, medida_cuello: 46, medida_busto_espalda: 125, porcentaje_grasa_total: null } },
        { id: "teresa-1", fecha: "2026-01-30", modalidad: "Virtual", antropometria_general: { peso_kg: 135.5, estatura_cm: 158, cintura_cm: 145, cadera_cm: 150, medida_abdomen: 148, medida_cuello: 48, medida_busto_espalda: 130, porcentaje_grasa_total: null } }
      ]
    }
  },
  {
    id: "roberto-sanchez",
    nombre: "Roberto Sánchez",
    edad: 30,
    ultima_cita: "2026-06-05",
    nutricionista_asignado: "Lic. Margarita",
    estado: "Activo",
    datos_clinicos: {
      generales: { sexo: "Masculino", fecha_evaluacion: "2026-06-05" },
      anamnesis: {
        objetivos: "Pérdida de Peso",
        habitos: { actividad: "Ligera" }
      },
      evaluaciones: [
        { id: "roberto-6", fecha: "2026-06-05", modalidad: "Presencial", antropometria_general: { peso_kg: 78.0, estatura_cm: 172, cintura_cm: 85, cadera_cm: 95, medida_abdomen: 88, medida_cuello: 38, medida_busto_espalda: 102, porcentaje_grasa_total: 20, porcentaje_musculo: 36.0 } },
        { id: "roberto-5", fecha: "2026-05-05", modalidad: "Presencial", antropometria_general: { peso_kg: 79.0, estatura_cm: 172, cintura_cm: 87, cadera_cm: 96, medida_abdomen: 90, medida_cuello: 38, medida_busto_espalda: 103, porcentaje_grasa_total: 21 }, biometria_inbody: { masa_magra_brazo_der: 45.0, pct_brazo_der: 950 } },
        { id: "roberto-4", fecha: "2026-04-05", modalidad: "Presencial", antropometria_general: { peso_kg: 80.0, estatura_cm: 17, cintura_cm: 88, cadera_cm: 97, medida_abdomen: 92, medida_cuello: 38, medida_busto_espalda: 104, porcentaje_grasa_total: 22, porcentaje_musculo: 35.5 } },
        { id: "roberto-3", fecha: "2026-03-05", modalidad: "Presencial", antropometria_general: { peso_kg: 82.0, estatura_cm: 172, cintura_cm: 90, cadera_cm: 98, medida_abdomen: 94, medida_cuello: 38, medida_busto_espalda: 105, porcentaje_grasa_total: null, porcentaje_musculo: null } },
        { id: "roberto-2", fecha: "2026-02-05", modalidad: "Presencial", antropometria_general: { peso_kg: 83.5, estatura_cm: 172, cintura_cm: 92, cadera_cm: 99, medida_abdomen: 96, medida_cuello: 38, medida_busto_espalda: 106, porcentaje_grasa_total: 24, porcentaje_musculo: 35.2 } },
        { id: "roberto-1", fecha: "2026-01-05", modalidad: "Presencial", antropometria_general: { peso_kg: 85.0, estatura_cm: 172, cintura_cm: 95, cadera_cm: 101, medida_abdomen: 100, medida_cuello: 38, medida_busto_espalda: 108, porcentaje_grasa_total: 25, porcentaje_musculo: 35.0 } }
      ]
    }
  }
];
