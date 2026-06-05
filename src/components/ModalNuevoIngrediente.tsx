"use client";

import { useState } from "react";
import { Sparkles, X, Plus, Check, Loader2, Zap } from "lucide-react";
import { analizarIngredienteIA, TAGS_DISPONIBLES, type SugerenciaNutricional } from "@/services/aiNutrition";

// ─── Tipos ────────────────────────────────────────────────────────────────────
export interface NuevoIngredienteData {
  id:            string;
  nombre:        string;
  categoria:     string;
  kcal_100g:     number;
  proteinas_100g: number;
  carbs_100g:    number;
  grasas_100g:   number;
  tags:          string[];
}

interface ModalNuevoIngredienteProps {
  onGuardar:  (ingrediente: NuevoIngredienteData) => void;
  onCancelar: () => void;
}

// ─── Colores por tag ──────────────────────────────────────────────────────────
const TAG_COLORS: Record<string, string> = {
  "Desayuno":          "bg-amber-100   text-amber-800   border-amber-200",
  "Media Mañana":      "bg-orange-100  text-orange-800  border-orange-200",
  "Almuerzo":          "bg-emerald-100 text-emerald-800 border-emerald-200",
  "Media Tarde":       "bg-sky-100     text-sky-800     border-sky-200",
  "Cena":              "bg-indigo-100  text-indigo-800  border-indigo-200",
  "Alto en Proteína":  "bg-rose-100    text-rose-800    border-rose-200",
  "Carbo Complejo":    "bg-yellow-100  text-yellow-800  border-yellow-200",
  "Grasas Saludables": "bg-lime-100    text-lime-800    border-lime-200",
  "Bajo IG":           "bg-teal-100    text-teal-800    border-teal-200",
  "Sin Gluten":        "bg-purple-100  text-purple-800  border-purple-200",
  "Bajo en Sodio":     "bg-cyan-100    text-cyan-800    border-cyan-200",
  "General":           "bg-slate-100   text-slate-700   border-slate-200",
};

// ─── Componente ───────────────────────────────────────────────────────────────
export default function ModalNuevoIngrediente({
  onGuardar,
  onCancelar,
}: ModalNuevoIngredienteProps) {
  const [nombre,   setNombre]   = useState("");
  const [kcal,     setKcal]     = useState<string>("");
  const [prot,     setProt]     = useState<string>("");
  const [carb,     setCarb]     = useState<string>("");
  const [grasa,    setGrasa]    = useState<string>("");
  const [tags,     setTags]     = useState<string[]>([]);
  const [analizando, setAnalizando] = useState(false);
  const [iaEjecutada, setIaEjecutada] = useState(false);

  // ── Autocompletar con IA ─────────────────────────────────────────────────
  const handleAutocompletar = async () => {
    if (!nombre.trim()) return;
    setAnalizando(true);
    setIaEjecutada(false);
    try {
      const sug: SugerenciaNutricional = await analizarIngredienteIA(nombre);
      setKcal(String(sug.kcal));
      setProt(String(sug.prot));
      setCarb(String(sug.carb));
      setGrasa(String(sug.grasa));
      setTags(sug.tags);
      setIaEjecutada(true);
    } catch {
      // Silencioso — el usuario puede llenar manualmente
    } finally {
      setAnalizando(false);
    }
  };

  // ── Toggle de tags ────────────────────────────────────────────────────────
  const toggleTag = (tag: string) => {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  // ── Guardar ───────────────────────────────────────────────────────────────
  const handleGuardar = () => {
    if (!nombre.trim() || !kcal) return;
    onGuardar({
      id:            `custom-${Date.now()}`,
      nombre:        nombre.trim(),
      categoria:     tags.includes("Alto en Proteína") ? "Proteína"
                   : tags.includes("Carbo Complejo")    ? "Carbohidrato"
                   : tags.includes("Grasas Saludables") ? "Grasa"
                   : "General",
      kcal_100g:     parseFloat(kcal)  || 0,
      proteinas_100g: parseFloat(prot) || 0,
      carbs_100g:    parseFloat(carb)  || 0,
      grasas_100g:   parseFloat(grasa) || 0,
      tags,
    });
  };

  const puedeGuardar = nombre.trim() !== "" && kcal !== "";

  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center z-[60] p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg border border-slate-100 overflow-hidden animate-in slide-in-from-bottom-6 duration-300">

        {/* ── HEADER ── */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 p-6 flex items-center justify-between">
          <div>
            <h2 className="text-white text-xl font-black flex items-center gap-2">
              <Zap className="w-5 h-5" /> Smart Add Ingrediente
            </h2>
            <p className="text-emerald-100 text-xs mt-0.5 font-medium">
              IA sugiere macros · tú corriges · todos ganan
            </p>
          </div>
          <button
            onClick={onCancelar}
            className="text-white/70 hover:text-white hover:bg-white/10 rounded-full p-1.5 transition"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ── BODY ── */}
        <div className="p-6 space-y-5">

          {/* Nombre + Botón IA */}
          <div>
            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-1.5">
              Nombre del Alimento
            </label>
            <div className="flex gap-2">
              <input
                id="smart-add-nombre"
                type="text"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAutocompletar()}
                placeholder="Ej. Pechuga de pollo, Quinua, Palta..."
                className="flex-1 border border-slate-200 rounded-xl px-4 py-3 text-slate-800 font-semibold text-sm focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 transition"
              />
              <button
                id="btn-autocompletar-ia"
                onClick={handleAutocompletar}
                disabled={analizando || !nombre.trim()}
                className="px-4 py-3 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl font-bold text-xs shadow-md hover:from-violet-600 hover:to-purple-700 active:scale-95 transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 whitespace-nowrap"
                title="Autocompletar macros con IA"
              >
                {analizando ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Analizando...</>
                ) : (
                  <><Sparkles className="w-4 h-4" /> ✨ Macros IA</>
                )}
              </button>
            </div>
            {/* Feedback IA */}
            {iaEjecutada && (
              <p className="mt-2 text-xs text-emerald-600 font-semibold flex items-center gap-1 animate-in fade-in duration-300">
                <Check className="w-3.5 h-3.5" />
                Macros sugeridos por IA · Ajusta los valores si tienes la etiqueta nutricional
              </p>
            )}
          </div>

          {/* Macros — 2×2 grid */}
          <div>
            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">
              Macronutrientes por 100g
            </label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { id: "macro-kcal",  label: "Calorías",     unit: "kcal", val: kcal,  set: setKcal,  color: "text-orange-600" },
                { id: "macro-prot",  label: "Proteínas",    unit: "g",    val: prot,  set: setProt,  color: "text-rose-600"   },
                { id: "macro-carb",  label: "Carbohidratos",unit: "g",    val: carb,  set: setCarb,  color: "text-amber-600"  },
                { id: "macro-grasa", label: "Grasas",        unit: "g",    val: grasa, set: setGrasa, color: "text-emerald-600"},
              ].map(({ id, label, unit, val, set, color }) => (
                <div key={id} className="relative">
                  <label htmlFor={id} className={`block text-[10px] font-black uppercase tracking-wider mb-1 ${color}`}>
                    {label}
                  </label>
                  <div className="relative border border-slate-200 rounded-xl bg-slate-50 focus-within:border-emerald-400 focus-within:ring-2 focus-within:ring-emerald-100 transition">
                    <input
                      id={id}
                      type="number"
                      min="0"
                      step="0.1"
                      value={val}
                      onChange={(e) => set(e.target.value)}
                      placeholder="0.0"
                      className="w-full bg-transparent px-3 py-2.5 text-slate-800 font-bold text-sm focus:outline-none pr-10"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                      {unit}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Tags de clasificación */}
          <div>
            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">
              Etiquetas Semánticas
              <span className="ml-1 text-slate-400 font-normal normal-case">(selecciona las que apliquen)</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {TAGS_DISPONIBLES.map((tag) => {
                const activo = tags.includes(tag);
                const colorClass = TAG_COLORS[tag] || "bg-slate-100 text-slate-700 border-slate-200";
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-black border transition-all duration-150 active:scale-95 ${
                      activo
                        ? `${colorClass} shadow-sm ring-2 ring-offset-1 ring-current/30`
                        : "bg-white text-slate-400 border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    {activo && <Check className="inline w-2.5 h-2.5 mr-0.5 -mt-0.5" />}
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── FOOTER ── */}
        <div className="bg-slate-50 border-t border-slate-100 px-6 py-4 flex justify-between items-center">
          <button
            onClick={onCancelar}
            className="text-sm font-bold text-slate-500 hover:text-slate-700 transition"
          >
            Cancelar
          </button>
          <button
            id="btn-guardar-ingrediente"
            onClick={handleGuardar}
            disabled={!puedeGuardar}
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-sm rounded-xl shadow transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Agregar al Catálogo
          </button>
        </div>
      </div>
    </div>
  );
}
