import { PrismaClient } from '@prisma/client'

// Inicializamos Prisma ignorando el log completo para que la salida sea limpia
const prisma = new PrismaClient({
  log: ['error'], // Solo mostrará errores si Prisma falla a nivel interno
});

async function main() {
  console.log('🔄 Iniciando test de conexión a Supabase...');
  
  try {
    // Intentamos hacer una consulta básica: obtener la fecha del servidor PostgreSQL
    const testConsulta = await prisma.$queryRaw`SELECT NOW()`;
    
    console.log('✅ ¡CONEXIÓN EXITOSA A SUPABASE!');
    console.log('Hora del servidor de Base de Datos:', testConsulta);
    console.log('\nTu Prisma ORM está listo para operar.');
  } catch (error) {
    console.error('❌ ERROR AL CONECTAR CON SUPABASE:');
    console.error('El error P1010 o P1001 suele indicar contraseña incorrecta, IP bloqueada o error en la sintaxis de DATABASE_URL.');
    console.error('\nDetalles del error:');
    console.error(error);
  } finally {
    await prisma.$disconnect();
    console.log('🔌 Conexión cerrada.');
  }
}

main();
