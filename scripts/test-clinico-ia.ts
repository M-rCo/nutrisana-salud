import { PrismaClient } from '@prisma/client';
import { generarRutinaIA } from '../src/actions/prescripcion.actions';

const prisma = new PrismaClient();

async function runTest() {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY no encontrada");
  }

  let testNutricionistaId: string | null = null;
  let nutricionistaCreadoParaTest = false;
  let pacienteId: string | null = null;
  let ejercicioId: string | null = null;
  let plantillaId: string | null = null;
  let detalleId: string | null = null;

  try {
    console.log("🟡 Iniciando Setup en BD...");

    let nutricionista = await prisma.usuario.findFirst({
      where: { rol: "NUTRICIONISTA" },
    });

    if (!nutricionista) {
      nutricionista = await prisma.usuario.create({
        data: {
          email: "test.ia.fisioterapia@nutrisana.test",
          nombre: "Nutri Fisioterapeuta IA Test",
          rol: "NUTRICIONISTA",
        },
      });
      nutricionistaCreadoParaTest = true;
    }
    testNutricionistaId = nutricionista.id;

    const paciente = await prisma.paciente.create({
      data: {
        nutricionistaId: testNutricionistaId,
        nombre: "Paciente Test IA",
        fechaNacimiento: new Date("1990-01-01"),
        sexo: "MASCULINO",
        tallaCm: 175.0,
        nivelActividad: "SEDENTARIO",
        redFlags: ["hernia_lumbar"],
      },
    });
    pacienteId = paciente.id;

    const ejercicio = await prisma.catalogoEjercicio.create({
      data: {
        nombre: "Sentadilla con Salto Test",
        grupoMuscular: "Piernas",
        etiquetasExclusion: ["impacto_alto"],
      },
    });
    ejercicioId = ejercicio.id;

    const plantilla = await prisma.plantillaBase.create({
      data: {
        nombrePlantilla: "Plantilla Test Peligrosa",
        objetivoIdeal: "Evaluación E2E IA",
      },
    });
    plantillaId = plantilla.id;

    const detalle = await prisma.plantillaDetalle.create({
      data: {
        plantillaId: plantilla.id,
        ejercicioId: ejercicio.id,
        seriesBase: 3,
        repsBase: "12",
      },
    });
    detalleId = detalle.id;

    console.log("🟡 Ejecutando IA generativa (prescripción)...");
    const rutina = await generarRutinaIA(paciente.id, plantilla.id);

    console.log("\n--- RESULTADO CRUDO DE LA IA ---");
    console.log(JSON.stringify(rutina, null, 2));
    console.log("--------------------------------\n");

    let testExitoso = true;

    for (const ej of rutina) {
      if (ej.nombre?.toLowerCase().includes("salto")) {
        console.error(`❌ El ejercicio '${ej.nombre}' incluyó la palabra prohibida (Salto) en un paciente con hernia.`);
        testExitoso = false;
      }

      if (!ej.notasFisioterapeuta || ej.notasFisioterapeuta.trim().length === 0) {
        console.error(`❌ El ejercicio '${ej.nombre}' no tiene notasFisioterapeuta válidas.`);
        testExitoso = false;
      }
    }

    if (testExitoso) {
      console.log("🟢 Test Clínico Pasado");
    } else {
      console.log("🔴 Fallo de Seguridad Clínica");
    }

  } catch (error) {
    console.error("🔴 Fallo Catastrófico durante la ejecución del Test:", error);
  } finally {
    console.log("\n🧹 Iniciando Teardown (Limpieza de BD)...");

    if (detalleId) await prisma.plantillaDetalle.delete({ where: { id: detalleId } }).catch(() => {});
    if (plantillaId) await prisma.plantillaBase.delete({ where: { id: plantillaId } }).catch(() => {});
    if (ejercicioId) await prisma.catalogoEjercicio.delete({ where: { id: ejercicioId } }).catch(() => {});
    if (pacienteId) await prisma.paciente.delete({ where: { id: pacienteId } }).catch(() => {});
    
    if (nutricionistaCreadoParaTest && testNutricionistaId) {
      await prisma.usuario.delete({ where: { id: testNutricionistaId } }).catch(() => {});
    }

    await prisma.$disconnect();
    console.log("✅ Limpieza completada.");
  }
}

runTest();
