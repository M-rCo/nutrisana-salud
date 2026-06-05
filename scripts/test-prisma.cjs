const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function test() {
  try {
    const count = await prisma.usuario.count();
    console.log('✅ Prisma conectado. Usuarios en BD:', count);
    
    const usuarios = await prisma.usuario.findMany({
      select: { id: true, email: true, rol: true }
    });
    console.log('Usuarios:', JSON.stringify(usuarios, null, 2));
  } catch (e) {
    console.error('❌ ERROR Prisma:', e.message);
    console.error('Código:', e.code);
  } finally {
    await prisma.$disconnect();
  }
}

test();
