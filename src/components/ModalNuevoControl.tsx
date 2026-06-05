"use client";

import { useState } from "react";
import { supabase } from "../lib/supabase";
import { Paciente } from "../types";

interface ModalNuevoControlProps {
  paciente: Paciente;
  onCerrar: () => void;
  onGuardado: (pacienteActualizado: Paciente) => void;
}

const hoy = new Date().toISOString().split("T")[0];

export default function ModalNuevoControl({ paciente, onCerrar, onGuardado }: ModalNuevoControlProps) {
  const dc = (paciente.datos_clinicos as any) || {};
  const sexo = dc?.generales?.sexo || "";
  const localPaciente = dc?.generales?.local || "San Borja";

  const [fecha, setFecha] = useState(hoy);
  const [modalidad, setModalidad] = useState<"Presencial" | "Virtual">("Presencial");
  const [local, setLocal] = useState(localPaciente);
  const [guardando, setGuardando] = useState(false);

  // Todos los campos de antropometría
  const [form, setForm] = useState({
    estatura_cm: "",
    peso_kg: "",
    cintura_cm: "",
    cadera_cm: "",
    medida_abdomen: "",
    medida_cuello: "",
    medida_busto_espalda: "",
    porcentaje_grasa_total: "",
    tasa_metabolica_basal: "",
    grasa_visceral: "",
    porcentaje_musculo: "",
    porcentaje_agua_total: "",
    // InBody segmental
    inbody_magra_tronco: "",
    inbody_pct_tronco: "",
    inbody_magra_brazo_der: "",
    inbody_pct_brazo_der: "",
    inbody_magra_brazo_izq: "",
    inbody_pct_brazo_izq: "",
    inbody_magra_pierna_der: "",
    inbody_pct_pierna_der: "",
    inbody_magra_pierna_izq: "",
    inbody_pct_pierna_izq: "",
    // Tanita
    tanita_masa_osea: "",
    tanita_grasa_visceral: "",
    tanita_edad_metabolica: "",
    tanita_segmental_tronco_magra: "",
    tanita_segmental_tronco_grasa: "",
    tanita_segmental_brazo_der_magra: "",
    tanita_segmental_brazo_der_grasa: "",
    tanita_segmental_brazo_izq_magra: "",
    tanita_segmental_brazo_izq_grasa: "",
    tanita_segmental_pierna_der_magra: "",
    tanita_segmental_pierna_der_grasa: "",
    tanita_segmental_pierna_izq_magra: "",
    tanita_segmental_pierna_izq_grasa: "",
  });

  const set = (campo: string, valor: string) =>
    setForm((prev) => ({ ...prev, [campo]: valor }));

  const [errorMsg, setErrorMsg] = useState("");

  const isInBody = local === "San Borja" || local === "San Miguel";
  const isTanita = local === "Los Olivos";
  const isVirtual = modalidad === "Virtual";

  const labelBusto =
    sexo === "Femenino" || sexo === "Mujer"
      ? "Medida de Busto (cm)"
      : sexo === "Masculino" || sexo === "Hombre"
      ? "Medida de Espalda (cm)"
      : "Busto / Espalda (cm)";

  const inputCls = "w-full bg-white border border-slate-300 rounded px-2 py-1.5 text-sm focus:ring-2 focus:ring-emerald-400";

  const guardar = async () => {
    setErrorMsg("");
    const valueTalla = parseFloat(form.estatura_cm);
    if (!form.estatura_cm || isNaN(valueTalla) || valueTalla <= 0) {
      setErrorMsg("La talla es un dato médico obligatorio.");
      return;
    }

    setGuardando(true);
    try {
      const nuevaEvaluacion: any = {
        id: crypto.randomUUID(),
        fecha,
        modalidad,
        local,
        antropometria_general: {
          estatura_cm: form.estatura_cm,
          peso_kg: form.peso_kg,
          cintura_cm: form.cintura_cm,
          cadera_cm: form.cadera_cm,
          medida_abdomen: form.medida_abdomen,
          medida_cuello: form.medida_cuello,
          medida_busto_espalda: form.medida_busto_espalda,
          porcentaje_grasa_total: form.porcentaje_grasa_total,
          tasa_metabolica_basal: form.tasa_metabolica_basal,
          grasa_visceral: form.grasa_visceral,
          porcentaje_musculo: form.porcentaje_musculo,
          porcentaje_agua_total: form.porcentaje_agua_total,
        },
        biometria_inbody: isInBody ? {
          masa_magra_tronco: form.inbody_magra_tronco,
          pct_tronco: form.inbody_pct_tronco,
          masa_magra_brazo_der: form.inbody_magra_brazo_der,
          pct_brazo_der: form.inbody_pct_brazo_der,
          masa_magra_brazo_izq: form.inbody_magra_brazo_izq,
          pct_brazo_izq: form.inbody_pct_brazo_izq,
          masa_magra_pierna_der: form.inbody_magra_pierna_der,
          pct_pierna_der: form.inbody_pct_pierna_der,
          masa_magra_pierna_izq: form.inbody_magra_pierna_izq,
          pct_pierna_izq: form.inbody_pct_pierna_izq,
        } : undefined,
        detalles_tanita: isTanita ? {
          masa_osea: form.tanita_masa_osea,
          grasa_visceral: form.tanita_grasa_visceral,
          edad_metabolica: form.tanita_edad_metabolica,
          segmental_tronco: form.tanita_segmental_tronco_magra,
          grasa_tronco: form.tanita_segmental_tronco_grasa,
          segmental_brazo_der: form.tanita_segmental_brazo_der_magra,
          grasa_brazo_der: form.tanita_segmental_brazo_der_grasa,
          segmental_brazo_izq: form.tanita_segmental_brazo_izq_magra,
          grasa_brazo_izq: form.tanita_segmental_brazo_izq_grasa,
          segmental_pierna_der: form.tanita_segmental_pierna_der_magra,
          grasa_pierna_der: form.tanita_segmental_pierna_der_grasa,
          segmental_pierna_izq: form.tanita_segmental_pierna_izq_magra,
          grasa_pierna_izq: form.tanita_segmental_pierna_izq_grasa,
        } : undefined,
      };

      // Prepend al array existente (el más reciente queda primero)
      const evaluacionesAnteriores: any[] = dc?.evaluaciones ?? [];
      const evaluacionesActualizadas = [nuevaEvaluacion, ...evaluacionesAnteriores];

      const { data, error } = await supabase
        .from("pacientes")
        .update({
          datos_clinicos: {
            ...dc,
            evaluaciones: evaluacionesActualizadas,
          },
          ultima_cita: fecha,
        })
        .eq("id", paciente.id)
        .select()
        .single();

      if (error) throw error;
      onGuardado(data as Paciente);
    } catch (err: any) {
      console.error("Error guardando control:", err);
      setErrorMsg(`Error al guardar: ${err?.message || ""}`);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">

        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-gradient-to-r from-emerald-50 to-white">
          <div>
            <h2 className="text-lg font-black text-slate-800">➕ Registrar Nuevo Control Clínico</h2>
            <p className="text-xs text-slate-500 mt-0.5">Paciente: <span className="font-semibold">{paciente.nombre}</span></p>
          </div>
          <button onClick={onCerrar} className="text-slate-400 hover:text-slate-700 text-2xl transition">×</button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {errorMsg && (
            <div className="bg-red-50 text-red-600 border border-red-200 p-3 rounded-xl text-sm font-bold animate-in fade-in zoom-in-95 duration-200">
              ⚠️ {errorMsg}
            </div>
          )}

          {/* ── Campo crítico: Fecha ── */}
          <div className="bg-blue-50 border-2 border-blue-300 rounded-xl p-4">
            <label className="block text-sm font-black text-blue-700 mb-2">📅 Fecha de Evaluación</label>
            <input
              type="date"
              value={fecha}
              max={hoy}
              onChange={e => setFecha(e.target.value)}
              className="w-full bg-white border-2 border-blue-400 rounded-lg px-3 py-2.5 text-lg font-bold text-blue-900 focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-xs text-blue-500 mt-1">Puedes seleccionar fechas pasadas para cargar datos históricos.</p>
          </div>

          {/* ── Modalidad ── */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-2">🖥️ Modalidad</label>
              <div className="flex gap-3">
                {(["Presencial", "Virtual"] as const).map(op => (
                  <label key={op} className="flex items-center gap-1.5 cursor-pointer">
                    <input type="radio" name="mod" value={op} checked={modalidad === op} onChange={() => setModalidad(op)} className="accent-emerald-600" />
                    <span className={`text-sm font-semibold ${modalidad === op ? "text-emerald-700" : "text-slate-400"}`}>{op === "Virtual" ? "🌐 Virtual" : "🏥 Presencial"}</span>
                  </label>
                ))}
              </div>
            </div>
            {!isVirtual && (
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Sede</label>
                <select value={local} onChange={e => setLocal(e.target.value)} className="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-sm focus:ring-2 focus:ring-emerald-400">
                  <option value="San Borja">📍 San Borja (InBody 770S)</option>
                  <option value="San Miguel">📍 San Miguel (InBody 120)</option>
                  <option value="Los Olivos">📍 Los Olivos (Tanita BC 568)</option>
                </select>
              </div>
            )}
          </div>

          {/* ── Medidas básicas (siempre) ── */}
          <div>
            <h3 className="text-xs font-black text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded mb-3">
              {isVirtual ? "Medidas Básicas" : "Medidas Generales"}
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {[
                { label: "Estatura (cm)", campo: "estatura_cm" },
                { label: "Peso actual (kg)", campo: "peso_kg" },
                { label: "Cintura (cm)", campo: "cintura_cm" },
                { label: "Cadera (cm)", campo: "cadera_cm" },
                { label: "Abdomen (cm)", campo: "medida_abdomen" },
                { label: "Cuello (cm)", campo: "medida_cuello" },
              ].map(({ label, campo }) => (
                <div key={campo}>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{label}</label>
                  <input type="number" step="0.1" value={(form as any)[campo]} onChange={e => set(campo, e.target.value)} className={inputCls} required={campo === "estatura_cm"} />
                </div>
              ))}
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">{labelBusto}</label>
                <input type="number" step="0.1" value={form.medida_busto_espalda} onChange={e => set("medida_busto_espalda", e.target.value)} className={inputCls} />
              </div>
            </div>
          </div>

          {/* ── Solo Presencial: bioimpedancia ── */}
          {!isVirtual && (
            <>
              <div>
                <h3 className="text-xs font-black text-slate-700 bg-slate-100 px-3 py-1.5 rounded mb-3">Bioimpedancia General</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {[
                    { label: "% Grasa Total", campo: "porcentaje_grasa_total" },
                    { label: "TMB (kcal)", campo: "tasa_metabolica_basal" },
                    { label: "Grasa Visceral (nivel)", campo: "grasa_visceral", step: "1" },
                    { label: isInBody ? "Masa Musculoesquelética (kg)" : "Masa Muscular (kg)", campo: "porcentaje_musculo" },
                    { label: isInBody ? "Agua Corporal (L)" : "Agua Corporal (%)", campo: "porcentaje_agua_total" },
                  ].map(({ label, campo, step }) => (
                    <div key={campo}>
                      <label className="block text-xs font-bold text-slate-600 mb-1">{label}</label>
                      <input type="number" step={step || "0.1"} value={(form as any)[campo]} onChange={e => set(campo, e.target.value)} className={inputCls} />
                    </div>
                  ))}
                </div>
              </div>

              {/* InBody Segmental */}
              {isInBody && (
                <div>
                  <h3 className="text-xs font-black text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded mb-3">⚖️ InBody — Análisis Segmental</h3>
                  <div className="space-y-2">
                    {[
                      { label: "Tronco", kg: "inbody_magra_tronco", pct: "inbody_pct_tronco" },
                      { label: "Brazo Derecho", kg: "inbody_magra_brazo_der", pct: "inbody_pct_brazo_der" },
                      { label: "Brazo Izquierdo", kg: "inbody_magra_brazo_izq", pct: "inbody_pct_brazo_izq" },
                      { label: "Pierna Derecha", kg: "inbody_magra_pierna_der", pct: "inbody_pct_pierna_der" },
                      { label: "Pierna Izquierda", kg: "inbody_magra_pierna_izq", pct: "inbody_pct_pierna_izq" },
                    ].map(({ label, kg, pct }) => (
                      <div key={kg} className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-xs font-bold text-slate-600 mb-1">{label} (kg)</label>
                          <input type="number" step="0.1" value={(form as any)[kg]} onChange={e => set(kg, e.target.value)} className={inputCls} />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-emerald-600 mb-1">{label} (%)</label>
                          <input type="number" step="0.1" value={(form as any)[pct]} onChange={e => set(pct, e.target.value)} className="w-full border border-emerald-300 rounded px-2 py-1.5 text-sm bg-emerald-50 focus:ring-2 focus:ring-emerald-400" placeholder="ej. 100" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tanita Segmental */}
              {isTanita && (
                <div>
                  <h3 className="text-xs font-black text-slate-800 bg-slate-100 px-3 py-1.5 rounded mb-3">⚖️ Tanita — Datos Específicos</h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
                    {[
                      { label: "Masa Ósea (kg)", campo: "tanita_masa_osea" },
                      { label: "Nivel Grasa Visceral", campo: "tanita_grasa_visceral" },
                      { label: "Edad Metabólica", campo: "tanita_edad_metabolica" }
                    ].map(({ label, campo }) => (
                      <div key={campo}>
                        <label className="block text-xs font-bold text-slate-600 mb-1">{label}</label>
                        <input type="number" step="0.1" value={(form as any)[campo]} onChange={e => set(campo, e.target.value)} className={inputCls} />
                      </div>
                    ))}
                  </div>
                  
                  <div className="space-y-2">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Análisis Segmental Desglosado</h4>
                    {[
                      { label: "Tronco", kg: "tanita_segmental_tronco_magra", pct: "tanita_segmental_tronco_grasa" },
                      { label: "Brazo Derecho", kg: "tanita_segmental_brazo_der_magra", pct: "tanita_segmental_brazo_der_grasa" },
                      { label: "Brazo Izquierdo", kg: "tanita_segmental_brazo_izq_magra", pct: "tanita_segmental_brazo_izq_grasa" },
                      { label: "Pierna Derecha", kg: "tanita_segmental_pierna_der_magra", pct: "tanita_segmental_pierna_der_grasa" },
                      { label: "Pierna Izquierda", kg: "tanita_segmental_pierna_izq_magra", pct: "tanita_segmental_pierna_izq_grasa" },
                    ].map(({ label, kg, pct }) => (
                      <div key={kg} className="grid grid-cols-2 gap-2 p-2 bg-slate-50 border border-slate-100 rounded-lg">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 mb-1">{label} (Magro kg)</label>
                          <input type="number" step="0.1" value={(form as any)[kg]} onChange={e => set(kg, e.target.value)} className={inputCls} />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-orange-600 mb-1">{label} (% Grasa)</label>
                          <input type="number" step="0.1" value={(form as any)[pct]} onChange={e => set(pct, e.target.value)} className="w-full border border-orange-300 rounded px-2 py-1.5 text-sm bg-orange-50 focus:ring-2 focus:ring-orange-400" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-5 py-4 border-t border-slate-100 bg-slate-50">
          <button onClick={onCerrar} className="px-4 py-2 text-sm font-bold text-slate-500 hover:text-slate-800 transition">Cancelar</button>
          <button
            onClick={guardar}
            disabled={guardando || !fecha}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2 rounded-xl text-sm font-black shadow-md transition disabled:opacity-50"
          >
            {guardando ? "Guardando..." : "💾 Guardar Control"}
          </button>
        </div>
      </div>
    </div>
  );
}
