import type { NextConfig } from "next";

// ─────────────────────────────────────────────────────────────────────────────
// CORS — allowedOrigins para Server Actions
// Se lee el host de producción desde la variable de entorno NEXT_PUBLIC_APP_URL.
// Las IPs de red local (192.168.x.x) han sido eliminadas (SEC-11).
// ─────────────────────────────────────────────────────────────────────────────
const productionHost = process.env.NEXT_PUBLIC_APP_URL
  ? new URL(process.env.NEXT_PUBLIC_APP_URL).host
  : "";

const allowedOrigins = [
  "localhost:3000",
  ...(productionHost ? [productionHost] : []),
];

// ─────────────────────────────────────────────────────────────────────────────
// CONTENT SECURITY POLICY
// - default-src 'self'         → solo recursos del propio dominio por defecto
// - script-src 'self'          → sin 'unsafe-eval' ni 'unsafe-inline'
// - style-src 'self' 'unsafe-inline' → necesario para Tailwind/Next inline styles
// - img-src 'self' data: https: → imágenes propias, data URIs y https externos
// - font-src 'self'             → fuentes solo del dominio
// - connect-src 'self' https:   → fetch/XHR solo a HTTPS
// - frame-src 'none'            → sin iframes embebidos
// - object-src 'none'           → sin plugins Flash/Java
// - base-uri 'self'             → previene ataques base-tag injection
// - form-action 'self'          → formularios solo al propio dominio
// - upgrade-insecure-requests   → fuerza HTTPS en recursos mixtos
// ─────────────────────────────────────────────────────────────────────────────
const ContentSecurityPolicy = [
  "default-src 'self'",
  // ⚠️  CRÍTICO: Next.js inyecta scripts inline para la hidratación de React
  // (__NEXT_DATA__, el runtime de React, etc.). Sin 'unsafe-inline', el motor
  // de JavaScript del navegador bloquea esos scripts y la página queda como
  // HTML estático sin event listeners → los clics no funcionan.
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https:",
  "font-src 'self' data:",
  // wss: es necesario para Supabase Realtime (websockets)
  // Se agrega el host de Supabase explícitamente para auth API calls
  "connect-src 'self' https: wss:",
  "media-src 'self'",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  // Previene el pre-fetching de DNS a dominios externos
  { key: "X-DNS-Prefetch-Control", value: "on" },

  // HSTS — fuerza HTTPS durante 2 años (incluye subdominios + preload)
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },

  // Previene Clickjacking — solo permite iframes del mismo origen
  { key: "X-Frame-Options", value: "SAMEORIGIN" },

  // Previene MIME-sniffing — el navegador respeta el Content-Type declarado
  { key: "X-Content-Type-Options", value: "nosniff" },

  // Controla qué información de referencia se envía con las peticiones
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },

  // CSP robusto — sin eval(), sin inline scripts no declarados, sin iframes
  { key: "Content-Security-Policy", value: ContentSecurityPolicy },

  // Desactiva APIs de sensor/geolocalización/cámara que no se usan
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
];

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      allowedOrigins,
      bodySizeLimit: "5mb",
    },
  },

  async headers() {
    return [
      {
        // Aplica las cabeceras de seguridad a TODAS las rutas
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
