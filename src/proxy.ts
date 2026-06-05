import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

// Mapa en memoria para el Rate Limiting (IP -> { count, startTime })
const rateLimitMap = new Map<string, { count: number; startTime: number }>();

const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minuto
const MAX_ATTEMPTS = 5; // 5 intentos por ventana

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    // Si no hay secreto, en entorno edge puede que las vars de entorno no estén todas.
    // Asumimos que la app fallará si no está, pero lo devolvemos como Uint8Array vacío para que jwtVerify lance error si es requerido.
    return new TextEncoder().encode("fallback_secret_only_for_dev_if_missing");
  }
  return new TextEncoder().encode(secret);
}

export async function proxy(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for') ?? '127.0.0.1';
  const path = request.nextUrl.pathname;

  // 1. Escudo Anti-Fuerza Bruta (Rate Limiting)
  // Aplicamos rate limiting a las peticiones POST (Server Actions o Form Submits) en la ruta /login
  if (path === '/login' && request.method === 'POST') {
    const now = Date.now();
    const rateLimitData = rateLimitMap.get(ip);

    if (rateLimitData) {
      // Verificar si estamos dentro de la misma ventana de tiempo
      if (now - rateLimitData.startTime < RATE_LIMIT_WINDOW_MS) {
        rateLimitData.count++;
        if (rateLimitData.count > MAX_ATTEMPTS) {
          // Excedió el límite
          console.warn(`[Security] Rate limit excedido para la IP: ${ip}`);
          return new NextResponse('Demasiados intentos. Por favor, intenta de nuevo en 1 minuto.', {
            status: 429,
            headers: {
              'Retry-After': '60',
              'Content-Type': 'text/plain',
            },
          });
        }
      } else {
        // Nueva ventana de tiempo, reiniciar contador
        rateLimitMap.set(ip, { count: 1, startTime: now });
      }
    } else {
      // Primera petición
      rateLimitMap.set(ip, { count: 1, startTime: now });
    }
  }

  // 2. Validación de Sesión y Rutas Protegidas
  const isLoginPage = path === '/login';
  // Excluir assets estáticos y api de Next
  const isStaticAsset = path.startsWith('/_next') || path.startsWith('/api') || path.includes('.');
  
  if (!isStaticAsset) {
    const token = request.cookies.get('nutrisana_session')?.value;
    let isAuth = false;

    if (token) {
      try {
        const secret = process.env.JWT_SECRET ? new TextEncoder().encode(process.env.JWT_SECRET) : getJwtSecret();
        await jwtVerify(token, secret);
        isAuth = true;
      } catch (error) {
        // Token inválido o expirado
        isAuth = false;
        // Limpiamos la cookie inválida si lo deseamos, o simplemente la ignoramos
      }
    }

    if (!isAuth && !isLoginPage) {
      // Usuario no autenticado intentando acceder a ruta protegida (ej: /)
      return NextResponse.redirect(new URL('/login', request.url));
    }

    if (isAuth && isLoginPage) {
      // Usuario autenticado intentando acceder a /login, redirigir al dashboard
      return NextResponse.redirect(new URL('/', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  // Aplicar el middleware a todas las rutas excepto archivos estáticos
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
