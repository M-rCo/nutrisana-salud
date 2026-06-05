/**
 * supabaseServer.ts
 *
 * Cliente de Supabase para uso EXCLUSIVO en Server Actions y código de servidor.
 * Utiliza la SERVICE_ROLE_KEY, que tiene permisos de superAdmin y BYPASS de RLS.
 *
 * ⚠️  NUNCA importar este archivo desde componentes 'use client' ni desde el browser.
 * ⚠️  Las variables de entorno NO llevan el prefijo NEXT_PUBLIC_ para que Next.js
 *     las mantenga exclusivamente en el bundle del servidor.
 * ⚠️  persistSession: false → el servidor no guarda tokens en memoria entre requests.
 */

import { createClient } from '@supabase/supabase-js';

// NEXT_PUBLIC_SUPABASE_URL está disponible tanto en cliente como en servidor.
// SUPABASE_SERVICE_ROLE_KEY es exclusiva del servidor (sin prefijo NEXT_PUBLIC_).
const supabaseUrl            = process.env.NEXT_PUBLIC_SUPABASE_URL  || '';
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!supabaseUrl || !supabaseServiceRoleKey) {
  // Advertencia en dev — no crashear el servidor en startup
  console.warn(
    '[supabaseServer] NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY no están definidas. ' +
    'Verifica tus variables de entorno de servidor.'
  );
}

export const supabaseAdmin = {
  get auth() {
    if (!supabaseUrl || !supabaseServiceRoleKey) {
      throw new Error("Faltan variables de entorno de Supabase en Vercel.");
    }
    return createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    }).auth;
  },
  get from() {
    if (!supabaseUrl || !supabaseServiceRoleKey) {
      throw new Error("Faltan variables de entorno de Supabase en Vercel.");
    }
    return createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    }).from;
  }
};
