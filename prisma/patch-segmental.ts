import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log("Parchando EvolucionClinica de Marco Quispe con datos Segmentales...");
  
  const marco = await prisma.paciente.findFirst({
    where: { nombre: { contains: "Marco Antonio Quispe" } },
    include: { citas: { include: { evolucion: true } } },
    orderBy: { createdAt: 'desc' }
  });

  if (!marco || !marco.citas[0] || !marco.citas[0].evolucion) return;

  const patch = await (prisma.evolucionClinica as any).update({
    where: { id: marco.citas[0].evolucion.id },
    data: {
      masaBrazoDerechoKg: 3.2,
      masaBrazoIzquierdoKg: 3.1,
      masaPiernaDerechaKg: 8.5,
      masaPiernaIzquierdaKg: 8.4,
      masaTroncoKg: 25.0
    }
  });

  console.log("✅ Evolución Clínica parcheada con Segmentales exitosamente.");
}

main().catch(console.error).finally(() => prisma.$disconnect());
