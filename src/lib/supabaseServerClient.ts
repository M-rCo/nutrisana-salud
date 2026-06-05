/**
 * supabaseServerClient.ts
 *
 * Cliente de Supabase para uso EXCLUSIVO en Server Actions y Server Components.
 *
 * Usa @supabase/ssr + cookies() de next/headers para leer el JWT que el
 * browser envía automáticamente en cada request. Es la única forma correcta
 * de autenticar al usuario dentro de un Server Action en Next.js App Router.
 *
 * ⚠️  NO usar el cliente browser (supabase.ts) en Server Actions:
 *     el cliente browser no tiene acceso a las cookies del request y
 *     siempre devolverá null en getUser() → Unauthorized.
 */

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createSupabaseServerClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dummy.supabase.co',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'dummy',
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // En un Server Component (no action) set() lanza — se ignora de forma segura.
          }
        },
      },
    }
  );
}
