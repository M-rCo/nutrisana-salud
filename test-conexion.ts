import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  log: ['error'], 
});

// Función para censurar el password de una URL de conexión PostgreSQL
function cleanDbUrl(url?: string) {
  if (!url) return 'URL NO DEFINIDA';
  try {
    const parsed = new URL(url);
    const host = parsed.hostname;
    const port = parsed.port || '5432';
    const user = parsed.username || 'default';
    // Censuramos el password reconstruyendo la URL de forma segura
    return `${parsed.protocol}//${user}:[CENSURADO]@${host}:${port}${parsed.pathname}`;
  } catch (error) {
    return 'URL INVALIDA O NO PARSEABLE'; // Para cadenas locales extrañas como prisma+postgres://
  }
}

async function runDiagnostic() {
  console.log('==================================================');
  console.log('⚙️ INIT: Diagnóstico Aislado de Conexión Prisma ⚙️');
  console.log('==================================================');

  const connectionString = process.env.DATABASE_URL;
  
  console.log('\nIntentando conectar a:');
  console.log(`📡 URL Configurada: ${cleanDbUrl(connectionString)}`);

  if (!connectionString) {
    console.error('\n❌ ERROR CRÍTICO: La variable DATABASE_URL es null o undefined.');
    console.error('Verifica si tienes un archivo .env válido en la raíz de tu proyecto.');
    process.exit(1);
  }

  try {
    console.log('\n[🔄] Ejecutando Prisma $queryRaw<SELECT 1> ...');
    
    // El timeout evita que el script se quede colgado si el host no responde (Ej. puerto bloqueado)
    const result = await Promise.race([
      prisma.$queryRawUnsafe('SELECT 1 as test'),
      new Promise((_, reject) => setTimeout(() => reject(new Error("TIMEOUT_ERROR")), 10000))
    ]);

    console.log('\n✅ ÉXITO: La base de datos aceptó la conexión y resolvió la consulta cruda.');
    console.log('Respuesta del servidor:', result);

  } catch (error: any) {
    console.error('\n❌ FALLO DE CONEXIÓN DETECTADO');
    console.log('--------------------------------------------------');
    
    // Manejo de Error de Timeout personalizado
    if (error.message === 'TIMEOUT_ERROR') {
      console.error('Tipo: TIME-OUT DE RED');
      console.error('El servidor no respondió después de 10 segundos. Revisa tu VPN, Firewall o si el Host/Puerto son correctos.');
    } 
    // Manejo estructurado de errores de Prisma (PrismaClientKnownRequestError)
    else if (error.code) {
      console.error(`Código Prisma: ${error.code}`);
      
      switch(error.code) {
        case 'P1000':
          console.error('Causa probable: Las credenciales son incorrectas (Usuario o Password inválidos).');
          break;
        case 'P1001':
          console.error('Causa probable: No se puede alcanzar el servidor de base de datos en el host y puerto dados (Servidor caído o bloqueado por IP).');
          break;
        case 'P1010':
          console.error('Causa probable: El usuario fue denegado para acceder a la base de datos (Falta de permisos o password ausente).');
          break;
        case 'P1017':
          console.error('Causa probable: Servidor cerró la conexión inesperadamente (Problema común con poolers mal configurados en Supabase).');
          break;
        default:
          console.error('Causa probable: Error interno de inicialización de motor Prisma.');
      }
      console.error(`\nMensaje técnico de Prisma:\n${error.message}`);
    } 
    // Otros errores genéricos
    else {
      console.error(`Error no catalogado:\n${error.message || error}`);
    }
    
    console.log('--------------------------------------------------');
  } finally {
    await prisma.$disconnect();
    console.log('\n🏁 Diagnóstico finalizado.');
  }
}

runDiagnostic();
