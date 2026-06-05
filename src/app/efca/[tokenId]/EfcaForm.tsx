"use client";

// ─────────────────────────────────────────────────────────────────────────────
// src/app/efca/[tokenId]/EfcaForm.tsx
//
// Client Component: cuestionario interactivo EFCA (16 ítems - Escala Likert).
// Arquitectura actualizada con UI Matriz para UX Desktop y tarjetero para Mobile.
// ─────────────────────────────────────────────────────────────────────────────

import { useState } from "react";
import { enviarRespuestaEfca } from "@/actions/efca.actions";

// ── Banco Clínico de Preguntas (Escala Likert 5 puntos) ────────────────────────
const PREGUNTAS = [
  "Como hasta sentirme muy lleno",
  "Calmo mis emociones con comida",
  "Pido más comida cuando termino mi plato",
  "Tengo la costumbre de picotear (picotear: realizar pequeñas ingestas entre las comidas principales desayuno, almuerzo, merienda o cena, sin medir la cantidad de lo que se come)",
  "Cuando empiezo a comer algo que me gusta mucho, me cuesta detenerme",
  "Suelo comer más de un plato en las comidas principales (almuerzo y/o cena)",
  "Picoteo entre comidas por ansiedad, aburrimiento, soledad, miedo, enojo, tristeza o cansancio",
  "Me siento tentado/a de comer cuando veo/huelo comida que me gusta y/o cuando paso frente a un kiosko, panadería, pizzería o fast food",
  "Desayuno todos los días",
  "Como en los momentos en que estoy aburrido, ansioso/a, nervioso/a, triste, cansado/a, enojado/a, solo/a",
  "Salteo algunas o al menos una de las comidas principales (desayuno, almuerzo, merienda o cena)",
  "Cuando estoy frente a la comida que me gusta mucho, aunque no tenga hambre, termino comiéndola",
  "Como mucha comida en poco tiempo",
  "Cuando como algo que me gusta mucho, finalizo toda la porción",
  "Cuando como algo que me gusta mucho, lo como muy rápido",
  "Paso más de 5 horas en el día sin comer",
];

const OPCIONES_RESPUESTA = [
  { valor: 1, label: "Nunca" },
  { valor: 2, label: "Rara vez" },
  { valor: 3, label: "A veces" },
  { valor: 4, label: "Casi siempre" },
  { valor: 5, label: "Siempre" },
];

interface EfcaFormProps {
  tokenId: string;
  aliasPaciente: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENTE PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
export default function EfcaForm({ tokenId, aliasPaciente }: EfcaFormProps) {
  // Estado: Array de 16 nulls inicialmente
  const [respuestas, setRespuestas] = useState<(number | null)[]>(Array(16).fill(null));

  const [cargando, setCargando] = useState(false);
  const [exito, setExito] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRadio = (index: number, val: number) => {
    const nuevas = [...respuestas];
    nuevas[index] = val;
    setRespuestas(nuevas);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validación lado cliente: verificar que todas las 16 preguntas tengan un valor
    if (respuestas.includes(null)) {
      // Buscar primera pregunta vacía para hacer auto-scroll a ella (opcional cognitivamente)
      const primerFaltante = respuestas.indexOf(null);
      setError(`Por favor responde la pregunta ${primerFaltante + 1}. Faltan respuestas en tu evaluación.`);
      
      const el = document.getElementById(`pregunta_row_${primerFaltante}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setCargando(true);
    try {
      const resultado = await enviarRespuestaEfca(tokenId, {
        respuestas: respuestas as number[],
      });

      if (resultado.success) {
        setExito(true);
      } else {
        setError(resultado.error ?? "Ocurrió un error inesperado al procesar la clínica. Intenta de nuevo.");
      }
    } catch {
      setError("Error de conexión. Por favor, verifica tu internet e intenta de nuevo.");
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="efca-root">
      <EfcaStyles />

      {/* Header Oficial Re-escalado */}
      <header className="flex flex-col items-center justify-center w-full mt-6 md:mt-10">
        <img 
          src="/logo.png" 
          alt="Nutrisana Salud" 
          className="h-20 md:h-28 w-auto object-contain drop-shadow-sm mb-4" 
        />
        <h1 className="text-lg md:text-2xl font-bold text-slate-700 text-center tracking-tight mb-8 px-4">
          Evaluación de Alimentación Conductual (EFCA)
        </h1>
      </header>

      {/* Card principal expandible */}
      <main className={`efca-card ${exito ? "efca-card-success" : ""}`}>
        {exito ? (
          /* ── Estado: Éxito ─────────────────────────────────────────── */
          <div className="efca-success">
            <div className="efca-success-icon-ring">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="efca-success-icon" aria-hidden="true">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
            <h1 className="efca-success-title">
              ¡Gracias, {aliasPaciente}! 🎉
            </h1>
            <p className="efca-success-body">
              Tu evaluación de 16 ítems ha sido encriptada y enviada de forma segura a tu expediente médico. Pronto tu profesional de salud incorporará estos resultados a tu plan.
            </p>
            <div className="efca-success-badge">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
              Enviado de forma segura · Enlace quemado
            </div>
          </div>
        ) : (
          /* ── Estado: Formulario ────────────────────────────────────── */
          <form id="efca-form" onSubmit={handleSubmit} noValidate>
            
            <div className="efca-greeting">
              <span className="efca-wave">👋</span>
              <h1 className="efca-greeting-title">
                Hola, <span className="efca-greeting-name">{aliasPaciente}</span>
              </h1>
              <p className="efca-greeting-body">
                Responde a las siguientes 16 afirmaciones según tus hábitos recientes. Recuerda que no hay respuestas correctas ni incorrectas.
              </p>
            </div>

            <div className="efca-matrix-container">
              {PREGUNTAS.map((pregunta, idx) => {
                const tieneError = error && respuestas[idx] === null;
                return (
                  <div key={idx} id={`pregunta_row_${idx}`} className={`efca-matrix-row ${tieneError ? "has-error" : ""}`}>
                    <div className="efca-matrix-question">
                      <span className="efca-matrix-num">{idx + 1}.</span>
                      <span className="efca-matrix-text">{pregunta}</span>
                    </div>
                    
                    <div className="efca-matrix-options">
                      {OPCIONES_RESPUESTA.map((opt) => {
                        const isSelected = respuestas[idx] === opt.valor;
                        return (
                          <label key={opt.valor} className={`efca-matrix-radio ${isSelected ? "selected" : ""}`}>
                            <input
                              type="radio"
                              name={`pregunta_${idx}`}
                              value={opt.valor}
                              checked={isSelected}
                              onChange={() => handleRadio(idx, opt.valor)}
                              className="efca-hidden-radio"
                            />
                            <div className="efca-radio-target">
                              <span className="efca-radio-custom"></span>
                              <span className="efca-radio-label">{opt.label}</span>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Error Container Flotante/Inferior */}
            {error && (
              <div className="efca-form-error" role="alert">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0, marginTop: "2px" }}>
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                {error}
              </div>
            )}

            <button type="submit" disabled={cargando} className="efca-submit-btn">
              {cargando ? (
                <>
                  <span className="efca-spinner" aria-hidden="true" />
                  Procesando resultados...
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="22" y1="2" x2="11" y2="13" />
                    <polygon points="22 2 15 22 11 13 2 9 22 2" />
                  </svg>
                  Finalizar Módulo y Enviar
                </>
              )}
            </button>
          </form>
        )}
      </main>

      <footer className="efca-footer">
        <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
        Conexión Clínica Protegida · Cuestionario Nutrisana
      </footer>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ESTILOS INLINE MIGRADOS (Mobile & Matriz Desktop)
// ─────────────────────────────────────────────────────────────────────────────
export function EfcaStyles() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');

      * { box-sizing: border-box; margin: 0; padding: 0; }

      .efca-root {
        font-family: 'Inter', system-ui, sans-serif;
        min-height: 100dvh;
        background: linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 40%, #f8fafc 100%);
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: 1.5rem 1rem 4rem;
      }

      .efca-header {
        display: flex; flex-direction: column; align-items: center; gap: 0.25rem;
        margin-bottom: 2rem; margin-top: 1rem; text-align: center;
      }
      .efca-logo-pill {
        display: inline-flex; align-items: center; gap: 0.5rem;
        background: #059669; color: #fff; font-size: 0.8rem; font-weight: 700;
        letter-spacing: 0.08em; text-transform: uppercase; padding: 0.35rem 1rem; border-radius: 999px;
      }
      .efca-subtitle { font-size: 0.8rem; color: #64748b; margin-top: 0.4rem; font-weight: 500;}

      .efca-card {
        width: 100%;
        max-width: 768px; /* Ancho mayor para acomodar la matriz en desktop */
        background: #ffffff;
        border-radius: 1.5rem;
        box-shadow: 0 4px 6px -1px rgba(0,0,0,0.06), 0 15px 25px -3px rgba(0,0,0,0.05), 0 0 0 1px rgba(5,150,105,0.08);
        padding: 2rem 1.25rem 2.5rem;
        transition: max-width 0.4s ease;
      }
      .efca-card-success { max-width: 480px; } /* Se achica para el UI de éxito */

      .efca-greeting {
        text-align: center;
        padding-bottom: 1.5rem;
        border-bottom: 1px solid #f1f5f9;
        margin-bottom: 1.5rem;
      }
      .efca-wave { font-size: 2rem; }
      .efca-greeting-title { font-size: 1.6rem; font-weight: 800; color: #0f172a; margin-top: 0.5rem; line-height: 1.2; }
      .efca-greeting-name { color: #059669; }
      .efca-greeting-body { font-size: 0.95rem; color: #64748b; margin-top: 0.75rem; line-height: 1.55; max-width: 500px; margin-left: auto; margin-right: auto; }

      /* ── MATRIZ DE PREGUNTAS ── */
      .efca-matrix-container {
        display: flex; flex-direction: column; gap: 1rem; margin-bottom: 2rem;
      }
      
      .efca-matrix-row {
        background: #fff; border: 1.5px solid #e2e8f0; border-radius: 1rem;
        padding: 1.25rem 1rem; transition: all 0.2s ease;
      }
      .efca-matrix-row:hover { border-color: #cbd5e1; box-shadow: 0 4px 10px rgba(0,0,0,0.02); }
      .efca-matrix-row.has-error { border-color: #fca5a5; background: #fef2f2; }
      
      .efca-matrix-question {
        display: flex; align-items: flex-start; gap: 0.6rem;
        font-size: 0.95rem; font-weight: 600; color: #1e293b; line-height: 1.45;
        margin-bottom: 1rem;
      }
      .efca-matrix-num {
        flex-shrink: 0; width: 1.8rem; height: 1.8rem; border-radius: 50%;
        background: #d1fae5; color: #065f46; font-size: 0.75rem; font-weight: 700;
        display: flex; align-items: center; justify-content: center; margin-top: 0.1rem;
      }

      /* Estilo mobile-first (Apilados verticalmente) */
      .efca-matrix-options {
        display: flex; flex-direction: column; gap: 0.5rem;
      }
      .efca-hidden-radio { display: none; }
      .efca-radio-target {
        display: flex; align-items: center; gap: 0.75rem;
        background: #f8fafc; border: 1px solid #e2e8f0; padding: 0.85rem 1rem;
        border-radius: 0.75rem; cursor: pointer; transition: all 0.2s ease;
        -webkit-tap-highlight-color: transparent;
      }
      .efca-matrix-radio.selected .efca-radio-target {
        background: #f0fdf4; border-color: #059669;
      }
      .efca-matrix-radio:hover .efca-radio-target { border-color: #94a3b8; }
      
      .efca-radio-custom {
        width: 18px; height: 18px; border-radius: 50%; border: 2px solid #cbd5e1;
        display: flex; align-items: center; justify-content: center; flex-shrink: 0;
        transition: border-color 0.15s ease;
      }
      .efca-radio-custom::after {
        content: ''; width: 8px; height: 8px; border-radius: 50%; background: #059669;
        transform: scale(0); transition: transform 0.15s cubic-bezier(0.34,1.56,0.64,1);
      }
      .efca-matrix-radio.selected .efca-radio-custom { border-color: #059669; }
      .efca-matrix-radio.selected .efca-radio-custom::after { transform: scale(1); }
      
      .efca-radio-label { font-size: 0.875rem; color: #475569; font-weight: 500;}
      .efca-matrix-radio.selected .efca-radio-label { color: #065f46; font-weight: 600; }

      /* ── BOTONES / ERRORES ── */
      .efca-submit-btn {
        width: 100%; padding: 1rem 1.5rem; background: linear-gradient(135deg, #059669 0%, #047857 100%);
        color: #ffffff; font-family: inherit; font-size: 1rem; font-weight: 700; border: none;
        border-radius: 0.875rem; cursor: pointer; display: flex; align-items: center; justify-content: center;
        gap: 0.5rem; box-shadow: 0 4px 12px rgba(5,150,105,0.35); min-height: 56px; transition: 0.2s ease;
        position: sticky; bottom: 1rem; z-index: 10;
      }
      .efca-submit-btn:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 6px 18px rgba(5,150,105,0.45); }
      .efca-submit-btn:active:not(:disabled) { transform: scale(0.98); }
      .efca-submit-btn:disabled { opacity: 0.7; cursor: not-allowed; }
      
      .efca-form-error {
        background: #fff1f2; border: 1px solid #fecdd3; border-radius: 0.75rem; padding: 1rem;
        color: #be123c; font-size: 0.9rem; font-weight: 600; display: flex; align-items: flex-start; gap: 0.5rem;
        margin-bottom: 1rem; animation: efca-pop 0.3s ease;
      }

      /* ── ANIMACIONES / EXITO ── */
      @keyframes efca-spin { to { transform: rotate(360deg); } }
      @keyframes efca-pop { 0% { transform: scale(0.95); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
      .efca-spinner { width: 18px; height: 18px; border: 2.5px solid rgba(255,255,255,0.4); border-top-color: #fff; border-radius: 50%; animation: efca-spin 0.7s linear infinite; }
      
      .efca-success { text-align: center; display: flex; flex-direction: column; align-items: center; gap: 1.25rem; padding: 1rem 0; animation: efca-pop 0.45s forwards; }
      .efca-success-icon-ring { width: 80px; height: 80px; border-radius: 50%; background: linear-gradient(135deg, #d1fae5, #a7f3d0); display: flex; align-items: center; justify-content: center; box-shadow: 0 0 0 8px rgba(5,150,105,0.1); }
      .efca-success-icon { width: 40px; height: 40px; color: #059669; }
      .efca-success-title { font-size: 1.4rem; font-weight: 800; color: #065f46; line-height: 1.25; }
      .efca-success-body { font-size: 0.95rem; color: #64748b; line-height: 1.6; max-width: 380px; }
      .efca-success-badge { display: inline-flex; align-items: center; gap: 0.4rem; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 999px; padding: 0.35rem 0.9rem; font-size: 0.75rem; font-weight: 600; color: #065f46; }

      .efca-footer { margin-top: 1.5rem; font-size: 0.75rem; color: #cbd5e1; display: flex; align-items: center; justify-content: center; gap: 0.35rem; }

      /* ── MEDIA QUERIES (DESKTOP METRIX UI) ── */
      @media (min-width: 768px) {
        .efca-card { padding: 3rem; }
        .efca-matrix-row {
          display: flex; flex-direction: column; gap: 1.5rem;
          padding: 1.5rem 1.5rem 1.75rem;
        }
        .efca-matrix-question { margin-bottom: 0; font-size: 1.05rem; }
        
        .efca-matrix-options {
          display: grid; grid-template-columns: repeat(5, 1fr); gap: 0.5rem;
        }
        
        .efca-radio-target {
          flex-direction: column; text-align: center; gap: 0.5rem; padding: 1rem 0.5rem;
          height: 100%; justify-content: center;
        }
        .efca-radio-label { font-size: 0.8rem; line-height: 1.2; }
      }
    `}</style>
  );
}
