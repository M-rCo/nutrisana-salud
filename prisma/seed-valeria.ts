import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Iniciando Test Inyección: Valeria Montes...');

  // 1. Verificar o crear la nutricionista
  let nutricionista = await prisma.usuario.findUnique({
    where: { email: "mylene.campana@email.com" }
  });

  if (!nutricionista) {
    console.log("Creando nutricionista temporal...");
    nutricionista = await prisma.usuario.create({
      data: {
        email: "mylene.campana@email.com",
        nombre: "Lic. Mylene Campaña",
        rol: "NUTRICIONISTA"
      }
    });
  }

  // 2. Transacciones Múltiples para asegurar el flujo estricto (1:N)
  const result = await prisma.$transaction(async (tx) => {
    
    // Check si existe para no duplicar en repetidas ejecuciones
    const existe = await tx.paciente.findUnique({
        where: { email: "valeria.montes@test.com" }
    });
    
    if (existe) {
        // Limpiarla antes de inyectar para asegurar data fresca
        await tx.paciente.delete({ where: { id: existe.id } });
    }

    console.log('Insertando core del Paciente...');
    const paciente = await tx.paciente.create({
      data: {
        nombre: "Valeria Montes",
        email: "valeria.montes@test.com",
        telefono: "955123456",
        fechaNacimiento: new Date("1989-09-18T00:00:00Z"),
        sexo: "Femenino",
        tallaCm: 162.0,
        sedePrimaria: "SAN_BORJA",
        nutricionista: {
            connect: { id: nutricionista!.id }
        },
        anamnesis: {
          create: {
            nivelActividad: "Sedentario",
            alergias: ["Mariscos (camarón, langostinos)", "Lactosa (solo tolera deslactosados/vegetal)"],
            alimentosFav: ["Tallarines verdes", "Lomo saltado", "Pollo a la brasa", "Pan francés", "Chocolates", "Dulces"],
            aversiones: ["Pescado hervido", "Brócoli", "Papaya", "Aceitunas", "Hígado"]
          }
        }
      }
    });

    console.log('Insertando Cita con Evolución Biométrica...');
    const cita = await tx.cita.create({
        data: {
            sede: "SAN_BORJA",
            tipoCita: "PRIMERA VEZ",
            estado: "COMPLETADA",
            fechaHora: new Date("2026-03-28T12:00:00Z"),
            paciente: { connect: { id: paciente.id } },
            nutricionista: { connect: { id: nutricionista!.id } }
        }
    });

    await tx.evolucionClinica.create({
        data: {
            pesoKg: 81.5,
            porcentajeGrasa: 44.4,
            masaMuscularKg: 24.5,
            porcentajeAgua: 40.5,
            grasaVisceral: 14.0,
            tmbCalculada: 1345.0,
            cita: { connect: { id: cita.id } },
            paciente: { connect: { id: paciente.id } }
        }
    });

    return paciente;
  });

  console.log('¡Inyección Exitosa! Paciente Valeria Montes Registrada.');
}

main()
  .catch((e) => {
    console.error("Fallo durante inyección:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
