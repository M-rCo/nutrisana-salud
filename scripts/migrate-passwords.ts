import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log("Iniciando migración de contraseñas...");
  const passwordBase = "Nutrisana2026!";
  const hash = await bcrypt.hash(passwordBase, 10);

  // Obtener usuarios sin contraseña
  const usuarios = await prisma.usuario.findMany({
    where: {
      OR: [
        { contrasena: null },
        { contrasena: "" }
      ]
    }
  });

  if (usuarios.length === 0) {
    console.log("No hay usuarios que requieran migración.");
    return;
  }

  console.log(`Se encontraron ${usuarios.length} usuarios para migrar.`);

  for (const usuario of usuarios) {
    await prisma.usuario.update({
      where: { id: usuario.id },
      data: { contrasena: hash }
    });
    console.log(`✅ Contraseña actualizada para: ${usuario.email}`);
  }

  console.log("Migración completada con éxito.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
