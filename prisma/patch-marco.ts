import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log("Parchando EvolucionClinica de Marco Quispe con datos fisicos...");
  
  // 1. Buscamos a Marco
  const marco = await prisma.paciente.findFirst({
    where: { nombre: { contains: "Marco Antonio Quispe" } },
    include: { citas: { include: { evolucion: true } } },
    orderBy: { createdAt: 'desc' }
  });

  if (!marco) {
    console.error("No se encontró a Marco Quispe.");
    return;
  }

  const cita = marco.citas[0];
  if (!cita || !cita.evolucion) {
    console.error("Marco no tiene cita con evolución clínica.");
    return;
  }

  // 2. Parcheamos usando any por si el cliente prisma.generate fue bloqueado por EPERM de Next.js
  const patch = await (prisma.evolucionClinica as any).update({
    where: { id: cita.evolucion.id },
    data: {
      porcentajeAgua: 36.1,
      cinturaCm: 94.0,
      caderaCm: 102.0,
      abdomenCm: 96.0,
      cuelloCm: 41.0
    }
  });

  console.log("✅ Evolución Clínica parcheada con éxito. ID:", patch.id);
}

main().catch(console.error).finally(() => prisma.$disconnect());
