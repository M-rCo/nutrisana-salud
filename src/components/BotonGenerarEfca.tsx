"use client";

// ─────────────────────────────────────────────────────────────────────────────
// src/components/BotonGenerarEfca.tsx
//
// Componente interno (nutricionista) para generar y compartir el Magic Link
// del test EFCA. Solo conoce el `pacienteId`; el tokenId lo devuelve el
// servidor tras verificar la sesión → Arquitectura Zero Trust preservada.
// ─────────────────────────────────────────────────────────────────────────────

import { useState } from "react";
import { generarTokenEfca } from "@/actions/efca.actions";

// ── Íconos SVG inline (sin dependencia de librería externa) ───────────────────

function IconLink({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}

function IconCopy({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function IconCheck({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function IconRefresh({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <polyline points="23 4 23 10 17 10" />
      <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
    </svg>
  );
}

function IconClock({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

function IconExternalLink({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  );
}

// ── Props ─────────────────────────────────────────────────────────────────────

interface BotonGenerarEfcaProps {
  pacienteId: string;
  nombrePaciente?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENTE PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────

export default function BotonGenerarEfca({
  pacienteId,
  nombrePaciente,
}: BotonGenerarEfcaProps) {
  const [cargando, setCargando]         = useState(false);
  const [linkGenerado, setLinkGenerado] = useState<string | null>(null);
  const [copiado, setCopiado]           = useState(false);
  const [error, setError]               = useState<string | null>(null);

  // ── Generar token y construir URL ─────────────────────────────────────────
  const handleGenerar = async () => {
    setCargando(true);
    setError(null);
    setLinkGenerado(null);

    try {
      const resultado = await generarTokenEfca(pacienteId);

      if (!resultado.success || !resultado.tokenId) {
        setError(resultado.error ?? "No se pudo generar el enlace. Intenta de nuevo.");
        return;
      }

      // Construir la URL pública con el tokenId — el pacienteId NUNCA aparece
      const url = `${window.location.origin}/efca/${resultado.tokenId}`;
      setLinkGenerado(url);
    } catch {
      setError("Error de conexión al generar el enlace. Verifica tu red.");
    } finally {
      setCargando(false);
    }
  };

  // ── Copiar al portapapeles con feedback de 2 segundos ─────────────────────
  const handleCopiar = async () => {
    if (!linkGenerado) return;
    try {
      await navigator.clipboard.writeText(linkGenerado);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      // Fallback para navegadores sin soporte de clipboard API
      const el = document.createElement("textarea");
      el.value = linkGenerado;
      el.style.position = "fixed";
      el.style.opacity  = "0";
      document.body.appendChild(el);
      el.focus();
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    }
  };

  // ── Reiniciar para generar un nuevo enlace ────────────────────────────────
  const handleReiniciar = () => {
    setLinkGenerado(null);
    setError(null);
    setCopiado(false);
  };

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="w-full">

      {/* ── Estado: Sin enlace generado aún ── */}
      {!linkGenerado && (
        <div className="flex flex-col gap-3">
          <button
            id={`btn-generar-efca-${pacienteId}`}
            type="button"
            onClick={handleGenerar}
            disabled={cargando}
            aria-busy={cargando}
            className={[
              "inline-flex items-center justify-center gap-2",
              "px-4 py-2.5 rounded-xl text-sm font-semibold",
              "transition-all duration-200 select-none",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
              cargando
                ? "bg-emerald-400 text-white cursor-not-allowed opacity-80"
                : "bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white shadow-sm hover:shadow-md",
            ].join(" ")}
          >
            {cargando ? (
              <>
                {/* Spinner CSS puro */}
                <span
                  className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"
                  aria-hidden="true"
                />
                Generando enlace...
              </>
            ) : (
              <>
                <IconLink className="w-4 h-4" />
                Generar Link EFCA
                {nombrePaciente && (
                  <span className="hidden sm:inline text-emerald-200 font-normal">
                    · {nombrePaciente}
                  </span>
                )}
              </>
            )}
          </button>

          {/* Aviso de vigencia */}
          {!cargando && (
            <p className="flex items-center gap-1.5 text-xs text-slate-400">
              <IconClock className="w-3 h-3 flex-shrink-0" />
              El enlace generado tendrá una vigencia de 24 horas y es de un solo uso.
            </p>
          )}

          {/* Error */}
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="w-3.5 h-3.5 flex-shrink-0 mt-0.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              {error}
            </div>
          )}
        </div>
      )}

      {/* ── Estado: Enlace generado con éxito ── */}
      {linkGenerado && (
        <div className="flex flex-col gap-3 animate-in fade-in slide-in-from-bottom-2 duration-300">

          {/* Cabecera de la tarjeta */}
          <div className="flex items-center gap-2">
            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-emerald-100">
              <IconCheck className="w-3.5 h-3.5 text-emerald-600" />
            </span>
            <p className="text-sm font-semibold text-emerald-700">
              ¡Enlace generado!
              {nombrePaciente && (
                <span className="font-normal text-slate-500"> · Para {nombrePaciente}</span>
              )}
            </p>
          </div>

          {/* Input de solo lectura + botón copiar */}
          <div className="flex items-stretch gap-2">
            <div className="relative flex-1 min-w-0">
              <input
                id={`efca-link-${pacienteId}`}
                type="text"
                readOnly
                value={linkGenerado}
                aria-label="Enlace EFCA generado"
                onClick={(e) => (e.target as HTMLInputElement).select()}
                className={[
                  "w-full px-3 py-2 pr-2 text-xs rounded-xl font-mono",
                  "bg-slate-50 border text-slate-600 truncate",
                  "cursor-pointer select-all outline-none",
                  "focus:ring-2 focus:ring-emerald-400 focus:border-emerald-400",
                  copiado ? "border-emerald-300 bg-emerald-50" : "border-slate-200",
                  "transition-colors duration-300",
                ].join(" ")}
              />
            </div>

            {/* Botón copiar */}
            <button
              id={`btn-copiar-efca-${pacienteId}`}
              type="button"
              onClick={handleCopiar}
              title="Copiar enlace al portapapeles"
              aria-label={copiado ? "Enlace copiado" : "Copiar enlace al portapapeles"}
              className={[
                "flex-shrink-0 inline-flex items-center justify-center gap-1.5",
                "px-3 py-2 rounded-xl text-xs font-semibold",
                "transition-all duration-200 focus-visible:outline-none",
                "focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                copiado
                  ? "bg-emerald-100 text-emerald-700 border border-emerald-300"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 active:scale-95",
              ].join(" ")}
            >
              {copiado ? (
                <>
                  <IconCheck className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">¡Copiado!</span>
                </>
              ) : (
                <>
                  <IconCopy className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Copiar</span>
                </>
              )}
            </button>

            {/* Botón abrir en nueva pestaña */}
            <a
              href={linkGenerado}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-2 inline-flex items-center px-3 py-2 border border-slate-300 shadow-sm text-sm font-medium rounded-md text-slate-700 bg-white hover:bg-slate-50"
            >
              Abrir Link
            </a>
          </div>

          {/* Mensaje de feedback y aviso + botón reiniciar */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              {copiado ? (
                <p className="text-xs font-semibold text-emerald-600 animate-in fade-in duration-200">
                  ✓ Enlace copiado al portapapeles
                </p>
              ) : (
                <p className="flex items-center gap-1 text-xs text-slate-400">
                  <IconClock className="w-3 h-3 flex-shrink-0" />
                  Válido por 24&nbsp;h · Solo un uso
                </p>
              )}
            </div>

            {/* Generar otro enlace */}
            <button
              type="button"
              onClick={handleReiniciar}
              title="Generar un nuevo enlace"
              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-400 rounded px-1"
            >
              <IconRefresh className="w-3 h-3" />
              Nuevo enlace
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
