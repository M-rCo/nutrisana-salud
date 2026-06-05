/**
 * scripts/seed-usuarios.ts
 *
 * Sincroniza los usuarios de Supabase Auth con la tabla `Usuario` de Prisma.
 *
 * CUÁNDO EJECUTAR:
 *   npx ts-node --project tsconfig.json -e "require('./scripts/seed-usuarios.ts')"
 *   — o más simple:
 *   npx tsx scripts/seed-usuarios.ts
 *
 * POR QUÉ ES NECESARIO:
 *   La autenticación vive en Supabase Auth (uuid propio por usuario).
 *   La lógica de negocio (pacientes, citas) vive en Prisma con FK a Usuario.id.
 *   Si el UUID de Supabase no existe en la tabla Usuario de Prisma, getPacientes
 *   devuelve [] (vacío) o Unauthorized porque el JOIN falla silenciosamente.
 *
 * SEGURIDAD:
 *   Usa SUPABASE_SERVICE_ROLE_KEY (admin) para listar todos los usuarios.
 *   Solo se ejecuta manualmente — NUNCA se expone como endpoint público.
 */

import { createClient } from "@supabase/supabase-js";
import { PrismaClient } from "@prisma/client";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  }
);

const prisma = new PrismaClient();

// Mapeo email → rol (según los usuarios reales del sistema)
const ROL_POR_EMAIL: Record<string, "ADMIN" | "NUTRICIONISTA"> = {
  "admin@nutrisana.pe":      "ADMIN",
  "margarita@nutrisana.pe":  "NUTRICIONISTA",
  "flor@nutrisana.pe":       "NUTRICIONISTA",
  "ximena@nutrisana.pe":     "NUTRICIONISTA",
  "jessica@nutrisana.pe":    "NUTRICIONISTA",
};

// Mapeo email → nombre para display
const NOMBRE_POR_EMAIL: Record<string, string> = {
  "admin@nutrisana.pe":      "Dr. Administrador",
  "margarita@nutrisana.pe":  "Lic. Margarita",
  "flor@nutrisana.pe":       "Lic. Flor",
  "ximena@nutrisana.pe":     "Lic. Ximena",
  "jessica@nutrisana.pe":    "Lic. Jessica",
};

async function seedUsuarios() {
  console.log("🌱 Iniciando sincronización Supabase Auth → Prisma Usuario...\n");

  // 1. Listar todos los usuarios de Supabase Auth
  const { data, error } = await supabaseAdmin.auth.admin.listUsers();

  if (error) {
    console.error("❌ Error al listar usuarios de Supabase Auth:", error.message);
    process.exit(1);
  }

  const authUsers = data.users;
  console.log(`📋 Usuarios encontrados en Supabase Auth: ${authUsers.length}`);

  let creados = 0;
  let actualizados = 0;
  let omitidos = 0;

  for (const authUser of authUsers) {
    const email = authUser.email;
    if (!email) {
      console.warn(`  ⚠️  Usuario sin email (id: ${authUser.id}) — omitido`);
      omitidos++;
      continue;
    }

    const rol     = ROL_POR_EMAIL[email]   ?? "NUTRICIONISTA";
    const nombre  = NOMBRE_POR_EMAIL[email] ?? email.split("@")[0];

    try {
      const resultado = await prisma.usuario.upsert({
        where: { id: authUser.id },
        create: {
          id:     authUser.id,     // ← MISMO UUID que Supabase Auth
          email:  email,
          nombre: nombre,
          rol:    rol,
        },
        update: {
          email:  email,
          nombre: nombre,
          rol:    rol,
        },
      });

      const accion = resultado ? "✅ Upsert" : "✅ OK";
      console.log(`  ${accion} → ${email} (${rol}) [id: ${authUser.id.slice(0, 8)}...]`);
      creados++;
    } catch (prismaError: any) {
      console.error(`  ❌ Error en upsert para ${email}:`, prismaError.message);
    }
  }

  console.log(`\n📊 Resumen:`);
  console.log(`   Procesados: ${creados + actualizados}`);
  console.log(`   Omitidos:   ${omitidos}`);
  console.log("\n✅ Sincronización completada.");

  await prisma.$disconnect();
}

seedUsuarios().catch((err) => {
  console.error("💥 Error fatal en el seed:", err);
  prisma.$disconnect();
  process.exit(1);
});
