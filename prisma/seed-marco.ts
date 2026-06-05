import { PrismaClient, Sede } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('--- Iniciando inserción transaccional de Marco Quispe ---');

  const data = {
    nombre: "Marco Antonio Quispe Solís",
    email: "marco.quispe@email.com",
    telefono: "999999999",
    fechaNacimiento: new Date("1990-08-20").toISOString(),
    sexo: "Masculino",
    tallaCm: 175.0,
    sedePrimaria: Sede.SAN_MIGUEL,
    nutricionista: {
        connect: { email: "arantxa.rodriguez@email.com" }
    },
    anamnesis: {
      create: {
        condiciones: [],
        alergias: ["Ninguna"],
        alimentosFav: ["Chifa", "Pollo asado"],
        alimentosAvers: ["Brócoli"],
        nivelActividad: "Moderado",
      }
    },
    citas: {
      create: {
        nutricionista: { connect: { email: "arantxa.rodriguez@email.com" } },
        sede: Sede.SAN_MIGUEL,
        tipoCita: "PRIMERA VEZ",
        estado: "COMPLETADA",
        fechaHora: new Date("2026-03-27T12:00:00Z").toISOString(),
        evolucion: {
          create: {
            pesoKg: 85.0,
            porcentajeGrasa: 26.0,
            masaMuscularKg: 35.0,
            grasaVisceral: 11.0,
            // NOTA ARQUITECTÓNICA: Los datos inBody segmentales (Brazos, Piernas, Tronco) 
            // no han sido migrados a la nueva tabla EvolucionClinica de schema.prisma aún.
            // Fueron omitidos temporalmente para evitar el error estricto de Prisma.
          }
        }
      }
    }
  };

  try {
    const { citas, ...pacienteData } = data;

    const resultado = await prisma.$transaction(async (tx) => {
      // 1. Crear Paciente y Anamnesis
      const nuevoPaciente = await tx.paciente.create({
        data: pacienteData
      });

      // 2. Si hay citas, conectarlas estrictamente de forma relacional
      if (citas && citas.create) {
        const citaData = citas.create;
        const { evolucion, ...restoCitaData } = citaData;
        
        const nuevaCita = await tx.cita.create({
            data: {
                ...restoCitaData,
                paciente: { connect: { id: nuevoPaciente.id } }
            }
        });

        if (evolucion && evolucion.create) {
            await tx.evolucionClinica.create({
                data: {
                    ...evolucion.create,
                    cita: { connect: { id: nuevaCita.id } },
                    paciente: { connect: { id: nuevoPaciente.id } }
                }
            });
        }
      }
      return nuevoPaciente;
    });

    console.log('Marco creado con éxito relacional', resultado.id);
  } catch (error: any) {
    console.error('FAIL CRÍTICO en la inyección de Marco:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
