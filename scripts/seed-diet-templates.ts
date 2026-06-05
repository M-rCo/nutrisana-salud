/**
 * scripts/seed-diet-templates.ts
 *
 * Script de inicialización de plantillas maestras de dieta (Biblioteca).
 * Carga 4 plantillas globales (creadorId: null) de alta calidad en PostgreSQL.
 *
 * ─── EJECUCIÓN ───────────────────────────────────────────────────────────────
 *   npx tsx scripts/seed-diet-templates.ts
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { PrismaClient } from '@prisma/client';
import * as dotenv       from 'dotenv';
import * as path         from 'path';
import * as fs           from 'fs';

// ── Cargar variables de entorno: .env.local tiene prioridad sobre .env ────────
const envLocalPath = path.resolve(process.cwd(), '.env.local');
const envPath      = path.resolve(process.cwd(), '.env');

if (fs.existsSync(envLocalPath)) {
  dotenv.config({ path: envLocalPath });
  console.log('📂  Variables cargadas desde .env.local');
} else if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
  console.log('📂  Variables cargadas desde .env');
} else {
  console.error('❌  No se encontró .env.local ni .env en la raíz del proyecto.');
  process.exit(1);
}

const prisma = new PrismaClient();

// Helper para clonar las comidas del Día 1 a todos los 7 días de la semana
function expandirA7Dias(dia1Comidas: any[]) {
  const dias: any = {};
  for (let i = 1; i <= 7; i++) {
    // Clonamos profundamente el menú del Día 1
    dias[`Día ${i}`] = JSON.parse(JSON.stringify(dia1Comidas));
  }
  return dias;
}

const PLANTILLAS_MAESTRAS = [
  {
    id: "plat-balanceada-1600",
    nombre: "Estándar Balanceada - Control de Peso",
    enfoque: "Déficit",
    objetivoCalorico: 1600,
    creadorId: null,
    comidasBase: [
      {
        titulo: "Desayuno",
        hora: "08:00 AM",
        macros: { calorias: 350, prot: 20, carb: 45, gras: 10 },
        preparacion: "",
        alimentos: [
          { nombre: "Avena en hojuelas", cantidad: 1, unidad: "taza" },
          { nombre: "Huevos", cantidad: 2, unidad: "unidad" },
          { nombre: "Manzana mediana", cantidad: 1, unidad: "unidad" }
        ]
      },
      {
        titulo: "Media Mañana",
        hora: "11:00 AM",
        macros: { calorias: 100, prot: 1, carb: 24, gras: 0 },
        preparacion: "",
        alimentos: [
          { nombre: "Papaya picada", cantidad: 1, unidad: "taza" }
        ]
      },
      {
        titulo: "Almuerzo",
        hora: "01:30 PM",
        macros: { calorias: 600, prot: 45, carb: 60, gras: 15 },
        preparacion: "Sazonar el pollo con sal, pimienta, ajo y sillao, cocinar a la plancha. Servir con el carbohidrato y ensalada con limón.",
        alimentos: [
          { nombre: "Pechuga de pollo a la plancha", cantidad: 1, unidad: "filete mediano" },
          { nombre: "Arroz integral o camote sancochado", cantidad: 0.5, unidad: "taza" },
          { nombre: "Ensalada fresca abundante", cantidad: 1, unidad: "porción" }
        ]
      },
      {
        titulo: "Media Tarde",
        hora: "05:00 PM",
        macros: { calorias: 150, prot: 10, carb: 15, gras: 2 },
        preparacion: "",
        alimentos: [
          { nombre: "Yogur natural descremado", cantidad: 1, unidad: "vaso" }
        ]
      },
      {
        titulo: "Cena",
        hora: "08:00 PM",
        macros: { calorias: 400, prot: 35, carb: 30, gras: 12 },
        preparacion: "Mezclar el atún con la cebolla, tomate y limón. Acompañar con galletas.",
        alimentos: [
          { nombre: "Atún en agua", cantidad: 1, unidad: "lata" },
          { nombre: "Zarza de tomate y cebolla", cantidad: 1, unidad: "porción" },
          { nombre: "Galletas de soda", cantidad: 4, unidad: "unidad" }
        ]
      }
    ],
    metadataExtra: {
      enfoque_deportivo: "¡Hola! Como tu fisioterapeuta, te recomiendo combinar este déficit controlado con entrenamiento de fuerza moderada para preservar masa muscular y optimizar tu quema de grasa en reposo. ¡Vamos a paso firme!",
      ejercicios_permitidos: [
        "Sentadillas asistidas con silla - 3 series de 12 reps",
        "Caminata activa al aire libre - 30 minutos diarios",
        "Puente de glúteos en colchoneta - 3 series de 15 reps",
        "Plancha abdominal suave - 3 series de 20 segundos"
      ],
      ejercicios_prohibidos: [
        "Saltos de alto impacto (Box Jumps)",
        "Running intenso sobre pavimento rígido",
        "Sentadilla con carga libre pesada sin supervisión"
      ],
      recomendaciones_cocina: [
        "Cocina tus proteínas con spray de aceite de oliva en lugar de chorro directo para ahorrar hasta 150 kcal al día.",
        "Mantén una botella de agua helada cerca; a veces la sed se confunde con hambre.",
        "Evita salsas comerciales altas en azúcar y prefiere limón, vinagre balsámico y hierbas frescas."
      ],
      despedida_motivacional: "Estoy sumamente orgullosa del compromiso que estás asumiendo con tu salud. Cada pequeña elección diaria suma. ¡A brillar hoy y siempre!"
    }
  },
  {
    id: "plat-hipertrofia-2000",
    nombre: "Recomposición Corporal e Hipertrofia",
    enfoque: "Hipertrofia",
    objetivoCalorico: 2000,
    creadorId: null,
    comidasBase: [
      {
        titulo: "Desayuno",
        hora: "08:00 AM",
        macros: { calorias: 450, prot: 30, carb: 55, gras: 12 },
        preparacion: "",
        alimentos: [
          { nombre: "Pan integral", cantidad: 2, unidad: "rebanadas" },
          { nombre: "Pollo deshilachado", cantidad: 3, unidad: "cucharadas" },
          { nombre: "Huevos sancochados", cantidad: 2, unidad: "unidad" },
          { nombre: "Café pasado", cantidad: 1, unidad: "taza" }
        ]
      },
      {
        titulo: "Media Mañana",
        hora: "11:00 AM",
        macros: { calorias: 250, prot: 5, carb: 30, gras: 12 },
        preparacion: "",
        alimentos: [
          { nombre: "Plátano de seda", cantidad: 1, unidad: "unidad" },
          { nombre: "Maní tostado", cantidad: 1, unidad: "puñado" }
        ]
      },
      {
        titulo: "Almuerzo",
        hora: "01:30 PM",
        macros: { calorias: 700, prot: 55, carb: 80, gras: 15 },
        preparacion: "Saltear la pechuga con abundante cebolla, tomate, vinagre y sillao sin aceite. Servir con rodajas de papa sancochada.",
        alimentos: [
          { nombre: "Lomo saltado de pollo de alta proteína", cantidad: 1, unidad: "porción grande" },
          { nombre: "Papa amarilla sancochada", cantidad: 1, unidad: "unidad mediana" }
        ]
      },
      {
        titulo: "Media Tarde",
        hora: "05:00 PM",
        macros: { calorias: 150, prot: 15, carb: 2, gras: 10 },
        preparacion: "",
        alimentos: [
          { nombre: "Huevos duros (claras)", cantidad: 2, unidad: "unidad" },
          { nombre: "Yema de huevo", cantidad: 1, unidad: "unidad" }
        ]
      },
      {
        titulo: "Cena",
        hora: "08:00 PM",
        macros: { calorias: 450, prot: 45, carb: 20, gras: 18 },
        preparacion: "Sazonar el pescado con ajo y orégano, cocinar a la plancha. Servir con las verduras.",
        alimentos: [
          { nombre: "Filete de pescado Bonito o Perico", cantidad: 1, unidad: "filete grande" },
          { nombre: "Brócoli y vainitas al vapor", cantidad: 1, unidad: "taza" }
        ]
      }
    ],
    metadataExtra: {
      enfoque_deportivo: "¡Hola guerrero/a! Para estimular la hipertrofia muscular y la recomposición, es indispensable entrenar al fallo o muy cerca de él en tus series de fuerza. ¡Este combustible te dará la energía necesaria para romper récords!",
      ejercicios_permitidos: [
        "Sentadillas profundas con mancuernas - 4 series de 10 reps",
        "Press de pecho con mancuernas - 4 series de 12 reps",
        "Peso muerto rumano - 4 series de 10 reps",
        "Dominadas asistidas o Jalón al pecho - 4 series de 12 reps"
      ],
      ejercicios_prohibidos: [
        "Sesiones de cardio prolongadas de más de 60 minutos en ayunas",
        "Entrenamiento de fuerza sin calentamiento articular previo",
        "Ejercicios con mala técnica por exceso de carga ego-lifting"
      ],
      recomendaciones_cocina: [
        "Usa especias como cúrcuma y pimienta negra para acelerar la recuperación muscular y desinflamar articulaciones.",
        "Mantén preparadas tus porciones de pollo deshilachado y papas sancochadas los domingos (batch cooking) para no fallar.",
        "Bebe al menos 3 litros de agua diarios para optimizar el transporte de nutrientes a las células musculares."
      ],
      despedida_motivacional: "Tu disciplina es el motor de tu transformación física y mental. ¡A entrenar duro y a nutrir cada fibra de tu cuerpo!"
    }
  },
  {
    id: "plat-lowcarb-1400",
    nombre: "Low-Carb / Definición Acelerada",
    enfoque: "Déficit",
    objetivoCalorico: 1400,
    creadorId: null,
    comidasBase: [
      {
        titulo: "Desayuno",
        hora: "08:00 AM",
        macros: { calorias: 350, prot: 25, carb: 8, gras: 25 },
        preparacion: "",
        alimentos: [
          { nombre: "Huevos revueltos con espinaca", cantidad: 3, unidad: "unidad" },
          { nombre: "Palta", cantidad: 0.25, unidad: "unidad" },
          { nombre: "Infusión de hierbas sin azúcar", cantidad: 1, unidad: "taza" }
        ]
      },
      {
        titulo: "Media Mañana",
        hora: "11:00 AM",
        macros: { calorias: 100, prot: 1, carb: 2, gras: 10 },
        preparacion: "",
        alimentos: [
          { nombre: "Aceitunas negras", cantidad: 5, unidad: "unidad" }
        ]
      },
      {
        titulo: "Almuerzo",
        hora: "01:30 PM",
        macros: { calorias: 450, prot: 40, carb: 15, gras: 20 },
        preparacion: "Cocinar el pescado al sudado con tomate, cebolla, culantro y chicha de jora. Servir con ensalada sin almidones.",
        alimentos: [
          { nombre: "Sudado de pescado norteño", cantidad: 1, unidad: "filete grande" },
          { nombre: "Ensalada de repollo y zanahoria", cantidad: 1, unidad: "porción" }
        ]
      },
      {
        titulo: "Media Tarde",
        hora: "05:00 PM",
        macros: { calorias: 150, prot: 15, carb: 3, gras: 8 },
        preparacion: "",
        alimentos: [
          { nombre: "Rollitos de jamón de pavo con queso fresco", cantidad: 2, unidad: "unidad" }
        ]
      },
      {
        titulo: "Cena",
        hora: "08:00 PM",
        macros: { calorias: 350, prot: 35, carb: 15, gras: 15 },
        preparacion: "Saltear el pollo con tiras de zucchini, pimiento, cebolla, kion y sillao.",
        alimentos: [
          { nombre: "Pollo saltado con zapallito italiano estilo wok", cantidad: 1, unidad: "porción regular" }
        ]
      }
    ],
    metadataExtra: {
      enfoque_deportivo: "¡Hola! Con una pauta baja en carbohidratos, tu cuerpo recurrirá de forma muy eficiente a los depósitos de grasa. Haz entrenamientos cortos pero intensos (HIIT o circuitos de fuerza) para maximizar la movilización lipídica.",
      ejercicios_permitidos: [
        "Zancadas estáticas (Lunges) - 3 series de 12 reps por pierna",
        "Circuito HIIT: 40s trabajo / 20s descanso (4 ejercicios)",
        "Flexiones de brazos apoyando rodillas - 3 series de 12 reps",
        "Plancha lateral - 3 series de 25 segundos por lado"
      ],
      ejercicios_prohibidos: [
        "Sesiones de cardio prolongadas de más de 60 minutos en ayunas",
        "Ejercicios pliométricos de muy alta intensidad con fatiga acumulada",
        "Levantamientos de fuerza máxima a bajas repeticiones"
      ],
      recomendaciones_cocina: [
        "Utiliza el zapallito italiano cortado en espirales (zoodles) como reemplazo perfecto y bajísimo en calorías para la pasta convencional.",
        "Sazona con abundante orégano, comino, pimentón y ajo para realzar los sabores naturales de tus pescados y pollos sin sumar calorías.",
        "Las aceitunas negras aportan grasas saludables monoinsaturadas que mantienen la saciedad activa por horas."
      ],
      despedida_motivacional: "La definición muscular requiere enfoque y consistencia. Estás esculpiendo una versión más fuerte y saludable de ti. ¡Mantente firme!"
    }
  },
  {
    id: "plat-andina-1600",
    nombre: "Menú Andino Saciante y Económico",
    enfoque: "Equilibrado",
    objetivoCalorico: 1600,
    creadorId: null,
    comidasBase: [
      {
        titulo: "Desayuno",
        hora: "08:00 AM",
        macros: { calorias: 350, prot: 18, carb: 45, gras: 10 },
        preparacion: "",
        alimentos: [
          { nombre: "Quinua carretillera con manzana y stevia", cantidad: 1, unidad: "taza" },
          { nombre: "Queso fresco andino", cantidad: 1, unidad: "tajada gruesa" },
          { nombre: "Huevo duro", cantidad: 1, unidad: "unidad" }
        ]
      },
      {
        titulo: "Media Mañana",
        hora: "11:00 AM",
        macros: { calorias: 80, prot: 1, carb: 18, gras: 0 },
        preparacion: "",
        alimentos: [
          { nombre: "Aguaymanto o fresas", cantidad: 1, unidad: "taza" }
        ]
      },
      {
        titulo: "Almuerzo",
        hora: "01:30 PM",
        macros: { calorias: 620, prot: 35, carb: 80, gras: 15 },
        preparacion: "Cocinar el guiso con aderezo base de ajo y cebolla. Servir sin arroz, con el huevo montado y la zarza.",
        alimentos: [
          { nombre: "Guiso de Tarwi o Lentejitas", cantidad: 1, unidad: "taza" },
          { nombre: "Huevo frito en teflón", cantidad: 1, unidad: "unidad" },
          { nombre: "Zarza criolla con limón", cantidad: 1, unidad: "porción" }
        ]
      },
      {
        titulo: "Media Tarde",
        hora: "05:00 PM",
        macros: { calorias: 150, prot: 3, carb: 25, gras: 4 },
        preparacion: "",
        alimentos: [
          { nombre: "Cancha paccho sin aceite", cantidad: 1, unidad: "puñado" }
        ]
      },
      {
        titulo: "Cena",
        hora: "08:00 PM",
        macros: { calorias: 400, prot: 35, carb: 30, gras: 10 },
        preparacion: "Caldo con kion, apio, poro y pechuga deshilachada. Sin fideos ni papa.",
        alimentos: [
          { nombre: "Caldo ligero o dieta de pollo reponedora", cantidad: 1, unidad: "plato hondo" }
        ]
      }
    ],
    metadataExtra: {
      enfoque_deportivo: "¡Hola! Los superalimentos andinos como la quinua y el tarwi aportan carbohidratos complejos de excelente asimilación y fibra saciante. Combina esto con una rutina de caminata vigorosa o subir escaleras para potenciar tu metabolismo.",
      ejercicios_permitidos: [
        "Subir escaleras activamente - 3 series de 3 minutos continuos",
        "Sentadillas clásicas - 3 series de 15 reps",
        "Elevaciones de talones (pantorrillas) - 3 series de 20 reps",
        "Plancha isométrica abdominal - 3 series de 30 segundos"
      ],
      ejercicios_prohibidos: [
        "Ejercicios con cargas libres extremas en la columna sin calentar",
        "Esfuerzos explosivos pliométricos de salto continuo sobre concreto",
        "Entrenamientos prolongados de crossfit de alta intensidad sin preparación técnica"
      ],
      recomendaciones_cocina: [
        "El tarwi es una menestra andina con un perfil proteico espectacular y bajo costo; úsala más en guisos y ensaladas.",
        "Prepara la cancha paccho en una sartén bien caliente tapada sin añadir aceite para un snack crujiente, saciante y saludable.",
        "El caldo de pollo es excelente para la cena; hidrata, aporta colágeno y relaja el sistema digestivo para dormir mejor."
      ],
      despedida_motivacional: "Aprovechar la riqueza de nuestra tierra es la forma más sabia y económica de nutrirnos. ¡Vas por un excelente camino, sigue adelante!"
    }
  }
];

async function seedDietTemplates() {
  console.log('\n🌱  Iniciando seed de plantillas maestras de dieta (Nutrisana)...\n');
  console.log(`   Objetivo: ${PLANTILLAS_MAESTRAS.length} plantillas globales\n`);
  console.log('─'.repeat(65));

  let creadosUupsertados = 0;
  let errores = 0;

  for (const plat of PLANTILLAS_MAESTRAS) {
    try {
      // 1. Unir el menú semanal de 7 días con los campos adicionales en un único objeto
      const estructuraJSONCompleta = {
        ...expandirA7Dias(plat.comidasBase),
        ...plat.metadataExtra
      };

      // 2. Ejecutar upsert determinista
      await prisma.plantillaDieta.upsert({
        where: { id: plat.id },
        create: {
          id: plat.id,
          nombre: plat.nombre,
          enfoque: plat.enfoque,
          objetivoCalorico: plat.objetivoCalorico,
          creadorId: null, // Globales de sistema
          estructuraJSON: estructuraJSONCompleta
        },
        update: {
          nombre: plat.nombre,
          enfoque: plat.enfoque,
          objetivoCalorico: plat.objetivoCalorico,
          creadorId: null,
          estructuraJSON: estructuraJSONCompleta
        }
      });

      console.log(`  ✅  Plantilla: "${plat.nombre}" (ID: ${plat.id})`);
      console.log(`      └─ Enfoque: ${plat.enfoque} | Calorías: ${plat.objetivoCalorico} kcal | Días 1-7 cargados ✓`);
      creadosUupsertados++;
    } catch (err: any) {
      console.error(`  ✗ Error al procesar "${plat.nombre}":`, err.message || err);
      errores++;
    }
  }

  console.log('\n' + '─'.repeat(65));
  console.log('📊  Resumen del seed de plantillas:');
  console.log(`    ✅  Cargadas/Sincronizadas:  ${creadosUupsertados}`);
  console.log(`    ✗   Errores:                 ${errores}`);
  console.log('─'.repeat(65));

  if (errores > 0) {
    console.warn('\n⚠️   Hubo errores al cargar algunas plantillas. Revisa los logs.\n');
  } else {
    console.log('\n🎉  ¡Seeding de plantillas de dieta completado con éxito!\n');
  }
}

seedDietTemplates()
  .catch((err: any) => {
    console.error('\n💥  Error fatal en la ejecución del seed:\n', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
