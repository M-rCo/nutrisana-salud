import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🔄 Iniciando poblado de base de datos nutricional...');

  // 1. Nutricionistas
  const nutris = [
    { nombre: 'Lic. Magaly Antinori', email: 'magaly.antinori@email.com' },
    { nombre: 'Lic. Jacqueline La Rosa', email: 'jacqueline.larosa@email.com' },
    { nombre: 'Lic. Arantxa Rodríguez', email: 'arantxa.rodriguez@email.com' },
    { nombre: 'Lic. Mylene Campaña', email: 'mylene.campana@email.com' }
  ];

  const dbNutris: Record<string, string> = {};
  for (const n of nutris) {
    const upserted = await prisma.usuario.upsert({
      where: { email: n.email },
      update: {},
      create: { nombre: n.nombre, email: n.email, rol: 'NUTRICIONISTA' }
    });
    dbNutris[n.nombre] = upserted.id;
  }
  console.log('✅ Nutricionistas generadas/verificadas.');

  // =============== PACIENTES VIRTUAL (MAGALY) ===============
  const idMagaly = dbNutris['Lic. Magaly Antinori'];
  
  const carlos = await prisma.paciente.upsert({
    where: { email: "carlos.mendoza@email.com" },
    update: {},
    create: {
      nombre: "Carlos Mendoza", email: "carlos.mendoza@email.com", nutricionistaId: idMagaly,
      telefono: "987654321", fechaNacimiento: new Date("1991-05-15"), sexo: "Masculino",
      tallaCm: 172, sedePrimaria: "VIRTUAL",
      anamnesis: { create: { alergias: [], alimentosFav: ["Pollo a la brasa", "Chaufa"], aversiones: ["Brócoli", "Pescado"], nivelActividad: "Sedentario" } }
    }
  });
  // Usamos un findFirst para prevenir duplicación de citas si corremos el seed doble
  let c1 = await prisma.cita.findFirst({ where: { pacienteId: carlos.id }});
  if(!c1) {
      c1 = await prisma.cita.create({ data: { pacienteId: carlos.id, nutricionistaId: idMagaly, sede: "VIRTUAL", tipoCita: "PRIMERA VEZ", estado: "COMPLETADA", fechaHora: new Date("2026-03-27T10:00:00Z") } });
      await prisma.evolucionClinica.create({ data: { pacienteId: carlos.id, citaId: c1.id, pesoKg: 85.0 } });
  }

  const lucia = await prisma.paciente.upsert({
    where: { email: "lucia.farfan@email.com" },
    update: {},
    create: {
      nombre: "Lucía Farfán", email: "lucia.farfan@email.com", nutricionistaId: idMagaly,
      telefono: "912345678", fechaNacimiento: new Date("1996-08-10"), sexo: "Femenino",
      tallaCm: 160, sedePrimaria: "VIRTUAL",
      anamnesis: { create: { alergias: ["Lactosa"], alimentosFav: ["Dulces", "Avena"], aversiones: ["Aceitunas"], nivelActividad: "Ligero" } }
    }
  });
  const l_citas = await prisma.cita.count({ where: { pacienteId: lucia.id }});
  if (l_citas === 0) {
      let pesosLucia = [76.0, 74.5, 73.0, 72.0, 70.8, 69.5];
      for(let i=0; i<6; i++) {
        // En enero hay 31 dias, 16+10x puede pasar a feb. Usamos milisegundos para ser exactos.
        const start = new Date("2026-01-16T10:00:00Z").getTime();
        const step = (new Date("2026-03-27T10:00:00Z").getTime() - start) / 5;
        const fecha = i === 5 ? new Date("2026-03-27T10:00:00Z") : new Date(start + step * i); 
        
        const c = await prisma.cita.create({ data: { pacienteId: lucia.id, nutricionistaId: idMagaly, sede: "VIRTUAL", tipoCita: i===0?"PRIMERA VEZ":"CONTROL", estado: "COMPLETADA", fechaHora: fecha } });
        await prisma.evolucionClinica.create({ data: { pacienteId: lucia.id, citaId: c.id, pesoKg: pesosLucia[i] } });
      }
  }

  // =============== PACIENTES LOS OLIVOS (JACQUELINE) ===============
  const idJackie = dbNutris['Lic. Jacqueline La Rosa'];
  
  const jorge = await prisma.paciente.upsert({
    where: { email: "jorge.quispe@email.com" },
    update: {},
    create: {
      nombre: "Jorge Quispe", email: "jorge.quispe@email.com", nutricionistaId: idJackie,
      telefono: "999888777", fechaNacimiento: new Date("1983-11-22"), sexo: "Masculino",
      tallaCm: 168, sedePrimaria: "LOS_OLIVOS",
      anamnesis: { create: { alergias: ["Mariscos"], alimentosFav: ["Menú criollo"], aversiones: ["Ensaladas"], nivelActividad: "Sedentario" } }
    }
  });
  let c3 = await prisma.cita.findFirst({ where: { pacienteId: jorge.id }});
  if(!c3) {
      c3 = await prisma.cita.create({ data: { pacienteId: jorge.id, nutricionistaId: idJackie, sede: "LOS_OLIVOS", tipoCita: "PRIMERA VEZ", estado: "COMPLETADA", fechaHora: new Date("2026-03-27T11:00:00Z") } });
      await prisma.evolucionClinica.create({ data: { pacienteId: jorge.id, citaId: c3.id, pesoKg: 82.5, porcentajeGrasa: 27.8, masaMuscularKg: 56.2, grasaVisceral: 13 } });
  }

  const maria = await prisma.paciente.upsert({
    where: { email: "maria.rojas@email.com" },
    update: {},
    create: {
      nombre: "María Elena Rojas", email: "maria.rojas@email.com", nutricionistaId: idJackie,
      telefono: "988777666", fechaNacimiento: new Date("1980-04-05"), sexo: "Femenino",
      tallaCm: 165, sedePrimaria: "LOS_OLIVOS",
      anamnesis: { create: { alergias: [], alimentosFav: ["Pan", "Tamales"], aversiones: ["Quinua", "Atún"], nivelActividad: "Moderado" } }
    }
  });
  const m_citas = await prisma.cita.count({ where: { pacienteId: maria.id }});
  if (m_citas === 0) {
      let pesosMaria = [70.0, 68.5, 67.0, 66.0, 65.0, 64.0];
      let musculosMaria = [41.0, 41.2, 41.5, 41.8, 42.1, 42.5];
      for(let i=0; i<6; i++) {
        const start = new Date("2026-01-16T10:00:00Z").getTime();
        const step = (new Date("2026-03-27T11:30:00Z").getTime() - start) / 5;
        const fecha = i === 5 ? new Date("2026-03-27T11:30:00Z") : new Date(start + step * i);
        const isLast = i === 5;
        const c = await prisma.cita.create({ data: { pacienteId: maria.id, nutricionistaId: idJackie, sede: "LOS_OLIVOS", tipoCita: i===0?"PRIMERA VEZ":"CONTROL", estado: "COMPLETADA", fechaHora: fecha } });
        await prisma.evolucionClinica.create({ data: { pacienteId: maria.id, citaId: c.id, pesoKg: pesosMaria[i], masaMuscularKg: musculosMaria[i], grasaVisceral: isLast ? 8 : undefined } });
      }
  }

  // =============== PACIENTES SAN MIGUEL (ARANTXA) ===============
  const idArantxa = dbNutris['Lic. Arantxa Rodríguez'];

  const andrea = await prisma.paciente.upsert({
    where: { email: "andrea.salazar@email.com" },
    update: {},
    create: {
      nombre: "Andrea Salazar", email: "andrea.salazar@email.com", nutricionistaId: idArantxa,
      telefono: "977665544", fechaNacimiento: new Date("1995-02-14"), sexo: "Femenino",
      tallaCm: 163, sedePrimaria: "SAN_MIGUEL",
      anamnesis: { create: { alergias: ["Maní"], alimentosFav: ["Makis", "Hamburguesas"], aversiones: ["Mondongo"], nivelActividad: "Ligero" } }
    }
  });
  let c5 = await prisma.cita.findFirst({ where: { pacienteId: andrea.id }});
  if(!c5) {
      c5 = await prisma.cita.create({ data: { pacienteId: andrea.id, nutricionistaId: idArantxa, sede: "SAN_MIGUEL", tipoCita: "PRIMERA VEZ", estado: "COMPLETADA", fechaHora: new Date("2026-03-27T14:00:00Z") } });
      await prisma.evolucionClinica.create({ data: { pacienteId: andrea.id, citaId: c5.id, pesoKg: 75.0, porcentajeGrasa: 33.5, grasaVisceral: 8 } });
  }

  const roberto = await prisma.paciente.upsert({
    where: { email: "roberto.wong@email.com" },
    update: {},
    create: {
      nombre: "Roberto Wong", email: "roberto.wong@email.com", nutricionistaId: idArantxa,
      telefono: "966554433", fechaNacimiento: new Date("1987-09-30"), sexo: "Masculino",
      tallaCm: 175, sedePrimaria: "SAN_MIGUEL",
      anamnesis: { create: { alergias: ["Fresas"], alimentosFav: ["Chifa"], aversiones: ["Tomate"], nivelActividad: "Intenso" } }
    }
  });
  const r_citas = await prisma.cita.count({ where: { pacienteId: roberto.id }});
  if (r_citas === 0) {
      let pesosRoberto = [88.0, 86.0, 84.5, 83.0, 81.8, 80.5];
      for(let i=0; i<6; i++) {
        const start = new Date("2026-01-16T10:00:00Z").getTime();
        const step = (new Date("2026-03-27T15:00:00Z").getTime() - start) / 5;
        const fecha = i === 5 ? new Date("2026-03-27T15:00:00Z") : new Date(start + step * i);
        const c = await prisma.cita.create({ data: { pacienteId: roberto.id, nutricionistaId: idArantxa, sede: "SAN_MIGUEL", tipoCita: i===0?"PRIMERA VEZ":"CONTROL", estado: "COMPLETADA", fechaHora: fecha } });
        await prisma.evolucionClinica.create({ data: { pacienteId: roberto.id, citaId: c.id, pesoKg: pesosRoberto[i], porcentajeGrasa: i===5?20.8:undefined, masaMuscularKg: i===5?60.5:undefined } });
      }
  }

  // =============== PACIENTES SAN BORJA (MYLENE) ===============
  const idMylene = dbNutris['Lic. Mylene Campaña'];

  const patty = await prisma.paciente.upsert({
    where: { email: "patricia.vallejos@email.com" },
    update: {},
    create: {
      nombre: "Patricia Vallejos", email: "patricia.vallejos@email.com", nutricionistaId: idMylene,
      telefono: "955443322", fechaNacimiento: new Date("1975-12-12"), sexo: "Femenino",
      tallaCm: 158, sedePrimaria: "SAN_BORJA",
      anamnesis: { create: { alergias: ["Sensibilidad Gluten"], alimentosFav: ["Aceite oliva", "Salmón"], aversiones: ["Fideos"], nivelActividad: "Sedentario" } }
    }
  });
  let c7 = await prisma.cita.findFirst({ where: { pacienteId: patty.id }});
  if(!c7) {
      c7 = await prisma.cita.create({ data: { pacienteId: patty.id, nutricionistaId: idMylene, sede: "SAN_BORJA", tipoCita: "PRIMERA VEZ", estado: "COMPLETADA", fechaHora: new Date("2026-03-27T16:00:00Z") } });
      await prisma.evolucionClinica.create({ data: { pacienteId: patty.id, citaId: c7.id, pesoKg: 74.0, porcentajeGrasa: 38.0, grasaVisceral: 10 } });
  }

  const mateo = await prisma.paciente.upsert({
    where: { email: "mateo.salazar@email.com" },
    update: {},
    create: {
      nombre: "Mateo Salazar", email: "mateo.salazar@email.com", nutricionistaId: idMylene,
      telefono: "944332211", fechaNacimiento: new Date("1999-03-03"), sexo: "Masculino",
      tallaCm: 180, sedePrimaria: "SAN_BORJA",
      anamnesis: { create: { alergias: [], alimentosFav: ["Pollo", "Avena"], aversiones: ["Coliflor"], nivelActividad: "Intenso" } }
    }
  });
  const mat_citas = await prisma.cita.count({ where: { pacienteId: mateo.id }});
  if (mat_citas === 0) {
      let pesosMateo = [84.0, 82.0, 80.5, 79.0, 78.0, 77.0];
      let musculosMateo = [35.0, 36.0, 37.0, 38.0, 39.0, 40.0];
      let grasasMateo = [24.5, 22.0, 20.0, 18.5, 17.0, 15.5];
      for(let i=0; i<6; i++) {
        const start = new Date("2026-01-16T10:00:00Z").getTime();
        const step = (new Date("2026-03-27T17:00:00Z").getTime() - start) / 5;
        const fecha = i === 5 ? new Date("2026-03-27T17:00:00Z") : new Date(start + step * i);
        const c = await prisma.cita.create({ data: { pacienteId: mateo.id, nutricionistaId: idMylene, sede: "SAN_BORJA", tipoCita: i===0?"PRIMERA VEZ":"CONTROL", estado: "COMPLETADA", fechaHora: fecha } });
        await prisma.evolucionClinica.create({ data: { pacienteId: mateo.id, citaId: c.id, pesoKg: pesosMateo[i], masaMuscularKg: musculosMateo[i], porcentajeGrasa: grasasMateo[i] } });
      }
  }

  console.log('🎉 Seed espectacularmente inyectado! (8 pacientes, 4 nutris, controles evolutivos).');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
