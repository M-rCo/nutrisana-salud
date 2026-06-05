"use client";

import { useState } from "react";
import { ItemComida, Alimento } from "../types";
import { MealOutput } from "../lib/dietEngine";
import { useRouter } from "next/navigation";
import { crearPlantillaBase } from "../actions/datos.actions";

interface PanelResumenProps {
  desayuno:         ItemComida[];
  almuerzo:         ItemComida[];
  cena:             ItemComida[];
  objetivoCalorico: number;
  menuDelDia:       MealOutput[];
  // onAbrirReporte eliminado: la Biblioteca no genera PDFs (exclusivo del expediente del paciente)
}

export default function PanelResumen({
  desayuno, almuerzo, cena, objetivoCalorico, menuDelDia,
}: PanelResumenProps) {

  const router = useRouter();

  // ── M2: Meta calórica dinámica — la nutricionista la ajusta para su plantilla ──
  const [metaKcal, setMetaKcal] = useState<number>(objetivoCalorico || 2000);

  // ── CTA: nombre y estado de guardado ──────────────────────────────────────
  const [nombrePlantilla, setNombrePlantilla] = useState("");
  const [guardado, setGuardado] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleGuardarPlantilla = async () => {
    if (!nombrePlantilla.trim()) return;
    
    const payload = {
      nombrePlantilla,
      objetivoIdeal: String(metaKcal) + " kcal"
    };

    const result = await crearPlantillaBase(payload);

    if (result.success) {
      console.log("💾 Plantilla guardada exitosamente:", result.data);
      setGuardado(true);
      setErrorMsg("");
      setTimeout(() => setGuardado(false), 3000);
      setNombrePlantilla("");
      router.refresh();
    } else {
      setErrorMsg("Error al guardar la plantilla: " + result.error);
    }
  };

  // ── Cálculo de macros ─────────────────────────────────────────────────────
  const todasLasComidas = [...desayuno, ...almuerzo, ...cena];

  const sumarMacro = (
    macroNombre: 'kcal_100g' | 'proteinas_100g' | 'carbs_100g' | 'grasas_100g' | 'fibra_100g',
    macroPlato:  'kcal' | 'proteinas' | 'carbs' | 'grasas' | 'fibra',
    macroKey:    'calorias' | 'prot' | 'carb' | 'gras',
    defaultVal = 0,
  ) => {
    const manualSum = todasLasComidas.reduce((suma, itemInfo) => {
      if (itemInfo.tipo === 'alimento') {
        const alimento = itemInfo.item as Alimento;
        return suma + (((itemInfo.cantidad_gramos * (alimento[macroNombre] ?? 0)) / 100));
      } else {
        const plato = itemInfo.item as import("../types").PlatoTipico;
        return suma + ((plato.macros_totales as any)[macroPlato] ?? defaultVal);
      }
    }, 0);
    const magicSum = menuDelDia.reduce((suma, meal) => suma + ((meal.macros as any)[macroKey] ?? defaultVal), 0);
    return manualSum + magicSum;
  };

  const caloriasTotales  = sumarMacro('kcal_100g',      'kcal',      'calorias');
  const proteinasTotales = sumarMacro('proteinas_100g', 'proteinas', 'prot');
  const carbsTotales     = sumarMacro('carbs_100g',     'carbs',     'carb');
  const grasasTotales    = sumarMacro('grasas_100g',    'grasas',    'gras');
  // Fibra: no entra en el % de macros calóricos, se muestra en gramos absolutos
  const fibraTotal       = sumarMacro('fibra_100g',     'fibra',     'calorias', 0);

  // ── M2: Barra calculada sobre metaKcal editable, no prop estática ─────────
  const metaSegura      = metaKcal > 0 ? metaKcal : 1;
  const porcentajeKcal  = Math.min((caloriasTotales / metaSegura) * 100, 100);
  const colorBarraKcal  = caloriasTotales > metaSegura ? "bg-red-500"   : "bg-emerald-500";
  const textoColorBarra = caloriasTotales > metaSegura ? "text-red-600" : "text-emerald-700";

  // ── M3: % de macros sobre kcal reales acumuladas ─────────────────────────
  // Fórmula clínica: proteína×4 kcal/g · carbo×4 kcal/g · grasa×9 kcal/g
  const kcalBase = caloriasTotales > 0 ? caloriasTotales : 1; // evitar ÷0
  const pctProt  = Math.round((proteinasTotales * 4) / kcalBase * 100);
  const pctCarb  = Math.round((carbsTotales     * 4) / kcalBase * 100);
  const pctGrasa = Math.round((grasasTotales    * 9) / kcalBase * 100);

  return (
    <div className="bg-white p-4 rounded-xl shadow border border-gray-100 flex flex-col h-full sticky top-4">
      <h2 className="text-lg font-bold mb-4 text-slate-800 border-b border-gray-100 pb-3 flex items-center gap-2">
        📊 Resumen y Objetivos
      </h2>

      {errorMsg && (
        <div className="mb-4 bg-red-50 text-red-600 border border-red-200 p-3 rounded-xl text-sm font-bold animate-in fade-in zoom-in-95 duration-200">
          ⚠️ {errorMsg}
        </div>
      )}

      {/* ── Progreso de Calorías ── */}
      <div className="mb-6">
        {/* M2: Label + input de meta calórica editable inline */}
        <div className="flex justify-between items-end mb-2">
          <span className="font-semibold text-gray-400 uppercase tracking-widest text-[10px]">
            Energía Consumida
          </span>
          <div className="flex items-baseline gap-1 group">
            <span className={`font-black text-xl ${textoColorBarra}`}>
              {caloriasTotales.toFixed(0)}
            </span>
            <span className="text-xs text-gray-400 font-medium">/</span>
            <div className="relative flex items-center">
              <input
                id="meta-kcal-input"
                type="number"
                min={500}
                max={9999}
                step={50}
                value={metaKcal}
                onChange={(e) => setMetaKcal(Number(e.target.value))}
                className="w-16 text-right text-sm font-black text-emerald-700 bg-emerald-50/50 border-b-2 border-dashed border-emerald-300 hover:border-emerald-500 hover:bg-emerald-100 cursor-pointer focus:outline-none focus:border-solid focus:border-emerald-600 transition-all rounded-t-sm px-1 py-0.5"
                title="Haz clic para ajustar la meta calórica"
              />
              <span className="absolute -right-3 top-0 text-[10px] opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                ✏️
              </span>
            </div>
            <span className="text-xs text-gray-400 font-medium ml-3">kcal</span>
          </div>
        </div>

        {/* Barra de progreso dinámica */}
        <div className="w-full bg-gray-100 rounded-full h-4 shadow-inner overflow-hidden">
          <div
            className={`${colorBarraKcal} h-4 rounded-full transition-all duration-700 ease-in-out`}
            style={{ width: `${porcentajeKcal}%` }}
          />
        </div>

        {caloriasTotales > metaSegura && (
          <p className="text-xs text-red-500 mt-2 font-bold bg-red-50 p-2 rounded border border-red-100">
            ⚠️ ¡ATENCIÓN! Se ha superado la cuota recomendada.
          </p>
        )}
      </div>

      {/* ── M3: Desglose de Macros con badges de % ── */}
      <div className="space-y-2.5 flex-1">
        <h3 className="font-bold text-gray-500 mb-2 text-[10px] uppercase tracking-widest border-b pb-1">
          Desglose de Macros
        </h3>

        {/* Proteínas */}
        <div className="bg-blue-50/50 p-3 rounded-lg flex justify-between items-center border-l-4 border-blue-500 shadow-sm hover:shadow hover:bg-blue-50 transition">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-base">🥩</span>
            <span className="font-bold text-blue-900">Proteínas</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-black text-blue-700 bg-white px-2 py-0.5 rounded text-sm">
              {proteinasTotales.toFixed(1)} <span className="text-[10px]">g</span>
            </span>
            <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded-md">
              {caloriasTotales > 0 ? `${pctProt}%` : "—"}
            </span>
          </div>
        </div>

        {/* Carbohidratos */}
        <div className="bg-amber-50/50 p-3 rounded-lg flex justify-between items-center border-l-4 border-amber-500 shadow-sm hover:shadow hover:bg-amber-50 transition">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-base">🌾</span>
            <span className="font-bold text-amber-900">Carbohidratos</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-black text-amber-700 bg-white px-2 py-0.5 rounded text-sm">
              {carbsTotales.toFixed(1)} <span className="text-[10px]">g</span>
            </span>
            <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded-md">
              {caloriasTotales > 0 ? `${pctCarb}%` : "—"}
            </span>
          </div>
        </div>

        {/* Grasas */}
        <div className="bg-orange-50/50 p-3 rounded-lg flex justify-between items-center border-l-4 border-orange-500 shadow-sm hover:shadow hover:bg-orange-50 transition">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-base">🥑</span>
            <span className="font-bold text-orange-900">Grasas</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-black text-orange-700 bg-white px-2 py-0.5 rounded text-sm">
              {grasasTotales.toFixed(1)} <span className="text-[10px]">g</span>
            </span>
            <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded-md">
              {caloriasTotales > 0 ? `${pctGrasa}%` : "—"}
            </span>
          </div>
        </div>

        {/* Fibra Alimentaria — saciedad en déficit calórico (no se mide en % de kcal) */}
        <div className="bg-emerald-50/50 p-3 rounded-lg flex justify-between items-center border-l-4 border-emerald-500 shadow-sm hover:shadow hover:bg-emerald-50 transition">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-base">🥦</span>
            <span className="font-bold text-emerald-900">
              Fibra <span className="text-[10px] font-normal text-emerald-600">(Saciedad)</span>
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-black text-emerald-700 bg-white px-2 py-0.5 rounded text-sm shadow-sm">
              {fibraTotal.toFixed(1)} <span className="text-[10px]">g</span>
            </span>
          </div>
        </div>
      </div>

      {/* ── M1: CTA GUARDAR PLANTILLA — al fondo, después del desglose ── */}
      <div className="mt-5 bg-emerald-50 p-4 border border-emerald-200 rounded-xl">
        <p className="text-[10px] font-black text-emerald-700 uppercase tracking-widest mb-3 flex items-center gap-1.5">
          <span>📚</span> Guardar como Plantilla Maestra
        </p>
        <input
          id="nombre-plantilla"
          type="text"
          value={nombrePlantilla}
          onChange={(e) => setNombrePlantilla(e.target.value)}
          placeholder="Nombre (ej. Low-Carb 1500 kcal)"
          className="w-full mb-3 px-3 py-2 border border-emerald-200 rounded-lg text-sm text-slate-700 font-medium bg-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 transition placeholder:text-slate-300"
        />
        <button
          id="btn-guardar-plantilla"
          onClick={handleGuardarPlantilla}
          disabled={!nombrePlantilla.trim()}
          className="w-full font-bold text-white px-4 py-3 rounded-lg flex items-center justify-center gap-2 transition-all shadow-md active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed bg-emerald-600 hover:bg-emerald-700"
        >
          {guardado ? (
            <><span>✅</span> ¡Plantilla guardada!</>
          ) : (
            <><span>💾</span> Guardar Plantilla Maestra</>
          )}
        </button>
      </div>

      {/* Footer */}
      <div className="mt-4 pt-3 border-t border-slate-100">
        <p className="text-[10px] font-semibold text-slate-300 text-center tracking-widest uppercase">
          Biblioteca · Nutrisana Salud · Beta V1
        </p>
      </div>
    </div>
  );
}
