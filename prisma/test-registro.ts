import { PrismaClient, Sede } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('--- Iniciando inserción transaccional ---');

  const data = {
    nombre: "Paciente Fantasma",
    email: "fantasma@email.com",
    telefono: "999888777",
    fechaNacimiento: new Date("1990-01-01").toISOString(),
    sexo: "Femenino",
    tallaCm: 165.5,
    sedePrimaria: Sede.VIRTUAL,
    nutricionista: {
        connect: { email: "magaly.antinori@email.com" }
    },
    anamnesis: {
      create: {
        condiciones: ["Prueba de concepto"],
        farmacos: null,
        suplementos: null,
        alergias: ["Ninguna"],
        nivelActividad: "Sedentario",
        alimentosFav: ["Pollo", "Arroz"],
        alimentosAvers: ["Pescado"],
      }
    },
    citas: {
      create: {
        nutricionista: { connect: { email: "magaly.antinori@email.com" } },
        sede: Sede.VIRTUAL,
        tipoCita: "PRIMERA VEZ",
        estado: "COMPLETADA",
        fechaHora: new Date().toISOString(),
        evolucion: {
          create: {
            pesoKg: 65.0,
            porcentajeGrasa: 25.0,
            masaMuscularKg: 35.0,
            grasaVisceral: 4.0,
            porcentajeAgua: 55.0,
            edadMetabolica: 30,
            tmbCalculada: 1400.0
          }
        }
      }
    }
  };

  try {
    const { citas, ...pacienteData } = data;

    const resultado = await prisma.$transaction(async (tx) => {
      const nuevoPaciente = await tx.paciente.create({
        data: pacienteData
      });

      if (citas && citas.create) {
        const citaData = citas.create;
        const { evolucion, ...restoCitaData } = citaData;
        
        const nuevaCita = await tx.cita.create({
            data: {
                ...restoCitaData,
                paciente: { connect: { id: nuevoPaciente.id } } // RELATIONAL CONNECT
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

    console.log('--- Paciente fantasma creado con éxito ---', resultado.id);
  } catch (error: any) {
    console.error('FAIL CRÍTICO en la autopsia relacional:');
    require('fs').writeFileSync('debug.txt', error.message || String(error));
  } finally {
    await prisma.$disconnect();
  }
}

main();
