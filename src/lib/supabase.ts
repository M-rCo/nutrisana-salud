// src/lib/supabase.ts
import { createBrowserClient } from '@supabase/ssr';

// Extraemos las variables de entorno para conectarnos a nuestra base de datos en Supabase.
// La URL es la dirección del servidor de Base de Datos.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dummy.supabase.co';
// La llave anónima nos permite acceder a realizar consultas seguras desde el navegador del usuario (Frontend).
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'dummy';

// Inicializamos y construimos el cliente "supabase" usando SSR para que
// guarde los tokens en COOKIES y los Server Actions puedan leerlos.
export const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);
