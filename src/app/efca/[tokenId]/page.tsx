// ─────────────────────────────────────────────────────────────────────────────
// src/app/efca/[tokenId]/page.tsx
//
// Página pública del Test EFCA — Acceso sin autenticación vía magic link.
//
// Arquitectura Zero Trust:
//   · El tokenId es la ÚNICA referencia que viaja por la URL.
//   · El pacienteId NUNCA se expone al cliente.
//   · La verificación del token ocurre en el Server Component (SSR).
//   · El formulario (Client Component) solo conoce el tokenId y el alias.
// ─────────────────────────────────────────────────────────────────────────────

import { verificarTokenEfca } from "@/actions/efca.actions";
import EfcaForm, { EfcaStyles } from "@/app/efca/[tokenId]/EfcaForm";

// ── Metadata dinámica para SEO ────────────────────────────────────────────────
export const metadata = {
  title: "Test EFCA · Nutrisana",
  description: "Responde tu cuestionario de alimentación emocional de forma segura.",
  robots: "noindex, nofollow", // página privada — no indexable
};

// ── Tipos de Next.js App Router ───────────────────────────────────────────────
interface PageProps {
  params: Promise<{ tokenId: string }>;
}

// ─────────────────────────────────────────────────────────────────────────────
// SERVER COMPONENT (async)
// Verifica el token en el servidor. Si es inválido → pantalla de error amable.
// Si es válido → renderiza el formulario cliente con el alias del paciente.
// ─────────────────────────────────────────────────────────────────────────────
export default async function EfcaPage({ params }: PageProps) {
  const { tokenId } = await params;

  // Verificación de token — ocurre exclusivamente en el servidor
  const resultado = await verificarTokenEfca(tokenId);

  // ── Estado: Token inválido o expirado ──────────────────────────────────────
  if (!resultado.valido) {
    return <PantallaError />;
  }

  // ── Estado: Token válido → renderizar formulario ───────────────────────────
  return (
    <EfcaForm
      tokenId={tokenId}
      aliasPaciente={resultado.aliasPaciente!}
    />
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SUBCOMPONENTE: Pantalla de error amable (Server Component puro)
// ─────────────────────────────────────────────────────────────────────────────
function PantallaError() {
  return (
    <div className="efca-root">
      <div className="efca-error-card">
        {/* Ícono de advertencia */}
        <div className="efca-error-icon-wrapper">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="efca-error-icon"
          >
            <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </div>

        <h1 className="efca-error-title">
          Este enlace ya expiró<br />o fue utilizado
        </h1>
        <p className="efca-error-body">
          Los enlaces del test EFCA son de un solo uso y tienen una vigencia de
          24 horas. Si necesitas completar el cuestionario, comunícate con tu
          nutricionista para que te envíe un nuevo enlace.
        </p>
        <div className="efca-error-badge">
          <span>🔒</span>
          <span>Acceso seguro · Solo uso único</span>
        </div>
      </div>

      <EfcaStyles />
    </div>
  );
}

