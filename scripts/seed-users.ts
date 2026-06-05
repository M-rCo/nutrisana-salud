/**
 * scripts/seed-users.ts
 *
 * Script de bootstrapping de usuarios para Nutrisana.
 * Sincroniza Supabase Auth ↔ tabla Usuario de Prisma en un solo comando.
 *
 * ─── PREREQUISITOS ───────────────────────────────────────────────────────────
 * · Variables de entorno cargadas desde .env
 * · Tabla `Usuario` migrada en PostgreSQL (prisma migrate deploy)
 * · Service Role Key activa en Supabase
 *
 * ─── EJECUCIÓN ───────────────────────────────────────────────────────────────
 *   npx tsx --env-file=.env scripts/seed-users.ts
 *
 * ─── SEGURIDAD ───────────────────────────────────────────────────────────────
 * · email_confirm: true  → las cuentas quedan activas sin email de verificación
 * · Contraseña por defecto: Nutrisana2026!  (cambiar en primer login)
 * · NUNCA commitear este archivo con contraseñas reales en producción
 * · El script es idempotente: puede correrse múltiples veces sin crear duplicados
 */

import { PrismaClient } from '@prisma/client';
import { createClient }  from '@supabase/supabase-js';
import * as dotenv       from 'dotenv';
import * as path         from 'path';
import * as fs           from 'fs';

// ── Cargar variables de entorno: .env.local tiene prioridad sobre .env ────────
const envLocalPath = path.resolve(process.cwd(), '.env.local');
const envPath      = path.resolve(process.cwd(), '.env');

if (fs.existsSync(envLocalPath)) {
  dotenv.config({ path: envLocalPath });
  console.log('📂  Variables cargadas desde .env.local');
} else if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
  console.log('📂  Variables cargadas desde .env');
} else {
  console.error('❌  No se encontró .env.local ni .env en la raíz del proyecto.');
  process.exit(1);
}

// ── Validación temprana de credenciales ────────────────────────────────────────────
// Acepta ambos formatos: con y sin prefijo NEXT_PUBLIC_
const SUPABASE_URL =
  process.env.SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  '';

const SUPABASE_SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!SUPABASE_URL) {
  console.error('\u274c  Falta SUPABASE_URL (o NEXT_PUBLIC_SUPABASE_URL) en tu archivo de entorno.');
  process.exit(1);
}

if (!SUPABASE_SERVICE_ROLE_KEY) {
  console.error('\u274c  Falta SUPABASE_SERVICE_ROLE_KEY en tu archivo de entorno.');
  console.error('\n   Para obtenerla:');
  console.error('   1. Ve a https://supabase.com/dashboard/project/_/settings/api');
  console.error('   2. Copia la clave \'service_role\' (secret).');
  console.error('   3. A\u00f1\u00e1dela a .env.local: SUPABASE_SERVICE_ROLE_KEY=tu_clave_aqui\n');
  process.exit(1);
}

// ── Inicializar clientes ──────────────────────────────────────────────────────
const prisma = new PrismaClient();

// Cliente Admin de Supabase — bypass completo de RLS y Email Confirmation
const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    persistSession:    false,
    autoRefreshToken:  false,
    detectSessionInUrl: false,
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// LISTA DE USUARIOS — Equipo actual de Nutrisana
// ─────────────────────────────────────────────────────────────────────────────
// ⚠️  Contraseña por defecto: cambiar tras el primer login.
//    Se recomienda que cada usuaria active "Forgot Password" para
//    establecer su propia contraseña en entornos de producción.
// ─────────────────────────────────────────────────────────────────────────────
const DEFAULT_PASSWORD = 'Nutrisana2026!';

type Rol = 'ADMIN' | 'NUTRICIONISTA';

interface UsuarioSeed {
  nombre: string;
  email:  string;
  rol:    Rol;
}

const USUARIOS: UsuarioSeed[] = [
  {
    nombre: 'Dr. Administrador',
    email:  'admin@nutrisana.pe',
    rol:    'ADMIN',
  },
  {
    nombre: 'Lic. Margarita',
    email:  'margarita@nutrisana.pe',
    rol:    'NUTRICIONISTA',
  },
  {
    nombre: 'Lic. Flor',
    email:  'flor@nutrisana.pe',
    rol:    'NUTRICIONISTA',
  },
  {
    nombre: 'Lic. Ximena',
    email:  'ximena@nutrisana.pe',
    rol:    'NUTRICIONISTA',
  },
  {
    nombre: 'Lic. Jessica',
    email:  'jessica@nutrisana.pe',
    rol:    'NUTRICIONISTA',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// FUNCIÓN PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
async function seedUsers(): Promise<void> {
  console.log('\n🌱  Iniciando seed de usuarios Nutrisana...\n');
  console.log(`   Objetivo: ${USUARIOS.length} usuarios\n`);
  console.log('─'.repeat(55));

  let creados    = 0;
  let existentes = 0;
  let errores    = 0;

  for (const usuario of USUARIOS) {
    try {
      // ── PASO 1: Crear usuario en Supabase Auth ──────────────────────────
      let supabaseUserId: string;

      const { data: createData, error: createError } =
        await supabaseAdmin.auth.admin.createUser({
          email:            usuario.email,
          password:         DEFAULT_PASSWORD,
          email_confirm:    true,   // ← Sin email de verificación necesario
          user_metadata: {
            nombre: usuario.nombre,
            rol:    usuario.rol,
          },
        });

      if (createError) {
        // ── Si ya existe en Supabase, recuperamos su UUID real ──────────
        const isAlreadyExists =
          createError.message.toLowerCase().includes('already registered') ||
          createError.message.toLowerCase().includes('already been registered') ||
          createError.message.toLowerCase().includes('email address is already');

        if (isAlreadyExists) {
          // Listar usuarios y buscar por email para obtener el UUID correcto
          const { data: listData, error: listError } =
            await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 });

          if (listError || !listData) {
            console.error(`  ✗ ${usuario.nombre} — No se pudo obtener la lista de usuarios: ${listError?.message}`);
            errores++;
            continue;
          }

          const userExistente = listData.users.find(u => u.email === usuario.email);

          if (!userExistente) {
            console.error(`  ✗ ${usuario.nombre} — Usuario reportado como existente pero no encontrado en Supabase Auth.`);
            errores++;
            continue;
          }

          supabaseUserId = userExistente.id;
          existentes++;
          console.log(`  ↩  ${usuario.nombre} — Ya existía en Supabase Auth (UUID: ${supabaseUserId.split('-')[0]}...)`);
        } else {
          // Error inesperado (red, permisos, cuota, etc.)
          console.error(`  ✗ ${usuario.nombre} — Error Supabase: ${createError.message}`);
          errores++;
          continue;
        }
      } else {
        // ── Usuario recién creado ─────────────────────────────────────
        supabaseUserId = createData.user.id;
        creados++;
        console.log(`  ✅  ${usuario.nombre} — Creado en Supabase Auth (UUID: ${supabaseUserId.split('-')[0]}...)`);
      }

      // ── PASO 2: Upsert en la tabla Usuario de Prisma ────────────────────
      // El mismo UUID de Supabase Auth se usa como PK en Prisma.
      // Esto garantiza que auth.users.id === public.Usuario.id → FK perfecta.
      await prisma.usuario.upsert({
        where: { id: supabaseUserId },
        create: {
          id:       supabaseUserId,
          email:    usuario.email,
          nombre:   usuario.nombre,
          rol:      usuario.rol,
          isActive: true,
        },
        update: {
          // En re-ejecuciones: actualizar nombre y rol, pero NO el email
          // (Supabase ya lo tiene como campo único inmutable)
          nombre:   usuario.nombre,
          rol:      usuario.rol,
          isActive: true,
        },
      });

      console.log(`       └─ Sincronizado en PostgreSQL (tabla Usuario) ✓`);

    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`  ✗ ${usuario.nombre} — Error inesperado: ${message}`);
      errores++;
    }
  }

  // ── Resumen final ─────────────────────────────────────────────────────────
  console.log('\n' + '─'.repeat(55));
  console.log('📊  Resumen del seed:');
  console.log(`    ✅  Creados:     ${creados} usuario(s)`);
  console.log(`    ↩   Ya existían: ${existentes} usuario(s)`);
  console.log(`    ✗   Errores:     ${errores} usuario(s)`);
  console.log('─'.repeat(55));

  if (errores > 0) {
    console.warn('\n⚠️   Algunos usuarios no pudieron procesarse. Revisa los logs anteriores.\n');
  } else {
    console.log('\n🎉  Seed completado sin errores. Sistema listo.\n');
  }
}

// ── Bootstrap y limpieza de conexiones ───────────────────────────────────────
seedUsers()
  .catch((err: unknown) => {
    console.error('\n💥  Error fatal en el seed:\n', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
