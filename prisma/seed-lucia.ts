import { PrismaClient, Sede } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Iniciando script de inyección de data de historial...');

  // 1. Obtener un nutricionista válido
  let nutri = await prisma.usuario.findFirst({
    where: { rol: 'NUTRICIONISTA' }
  });

  if (!nutri) {
    nutri = await prisma.usuario.create({
      data: {
        email: 'nutri.demo.historial@nutrisana.com',
        nombre: 'Nutricionista Demo',
        rol: 'NUTRICIONISTA'
      }
    });
  }

  // 2. Buscar o crear a la paciente Lucía Farfán
  let lucia = await prisma.paciente.findFirst({
    where: { nombre: { contains: 'Lucía Farfán' } }
  });

  if (!lucia) {
    lucia = await prisma.paciente.create({
      data: {
        nombre: 'Lucía Farfán',
        email: 'lucia.farfan@example.com',
        fechaNacimiento: new Date('1990-05-15'),
        sexo: 'Femenino',
        tallaCm: 165.0,
        sedePrimaria: 'SAN_MIGUEL',
        nutricionistaId: nutri.id,
      }
    });
    console.log('Paciente "Lucía Farfán" creada.');
  } else {
    console.log('Paciente "Lucía Farfán" encontrada. ID:', lucia.id);
  }

  // 3. Limpiar historial viejo de Lucía para tener exactamente 6 citas limpias
  await prisma.evolucionClinica.deleteMany({
    where: { pacienteId: lucia.id }
  });
  
  await prisma.cita.deleteMany({
    where: { pacienteId: lucia.id }
  });
  console.log('Historial previo limpio.');

  // 4. Inyección de 6 Controles Históricos
  const historial = [
    { mesesAtras: 5, peso: 78.0, grasa: 35.0, musculo: 22.0, cintura: 94.0 }, // Control 1 (Hace 5 meses, es decir, mes 1 de 6)
    { mesesAtras: 4, peso: 76.5, grasa: 33.5, musculo: 22.5, cintura: 91.0 }, // Control 2
    { mesesAtras: 3, peso: 74.0, grasa: 32.0, musculo: 23.0, cintura: 88.0 }, // Control 3
    { mesesAtras: 2, peso: 72.5, grasa: 30.5, musculo: 23.5, cintura: 86.0 }, // Control 4
    { mesesAtras: 1, peso: 71.0, grasa: 29.5, musculo: 24.0, cintura: 84.0 }, // Control 5
    { mesesAtras: 0, peso: 69.5, grasa: 28.0, musculo: 24.5, cintura: 82.0 }, // Control 6 (Actual)
  ];

  for (let i = 0; i < historial.length; i++) {
    const data = historial[i];
    
    // Calcular fecha retrógrada
    const fecha = new Date();
    fecha.setMonth(fecha.getMonth() - data.mesesAtras);
    
    const esPrimeraVez = (i === 0) ? 'PRIMERA VEZ' : 'CONTROL';
    const sedeCita: Sede = (i % 2 === 0) ? 'SAN_MIGUEL' : 'VIRTUAL'; // Simulamos intermitencia en sedes

    await prisma.cita.create({
      data: {
        pacienteId: lucia.id,
        nutricionistaId: nutri.id,
        sede: sedeCita,
        tipoCita: esPrimeraVez,
        estado: 'COMPLETADA',
        fechaHora: fecha,
        evolucion: {
          create: {
            pacienteId: lucia.id,
            fechaControl: fecha,
            pesoKg: data.peso,
            porcentajeGrasa: data.grasa,
            masaMuscularKg: data.musculo,
            cinturaCm: data.cintura,
            tmbCalculada: 1400 + (Math.random() * 50), // Simulando variabilidad natural
          }
        }
      }
    });

    console.log(`Cita ${i + 1}/6 inyectada (Fecha: ${fecha.toISOString().split('T')[0]}) | Peso: ${data.peso} kg`);
  }

  console.log('✅ PROTOCOLO DE HISTORIAL CLÍNICO COMPLETADO CON ÉXITO.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
