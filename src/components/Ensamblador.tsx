"use client";

import { useState } from "react";
import { ItemComida, Alimento } from "../types";
import { MealOutput } from "../lib/dietEngine";
import MealCard from "./MealCard";
import { Sparkles } from "lucide-react";

interface EnsambladorProps {
  desayuno: ItemComida[];
  almuerzo: ItemComida[];
  cena: ItemComida[];
  onEliminarItem: (id_unico: string, seccion: "desayuno" | "almuerzo" | "cena") => void;
  menuDelDia: MealOutput[];
  plantillaSeleccionada: string;
  onSetPlantilla: (val: string) => void;
  onGenerar: () => void;
  plantillasDB?: any[]; // 🌟 Acepta la BD
}

export default function Ensamblador({
  desayuno, almuerzo, cena, onEliminarItem,
  menuDelDia, plantillaSeleccionada, onSetPlantilla, onGenerar, plantillasDB = []
}: EnsambladorProps) {

  const [horas, setHoras] = useState({
    desayuno: "",
    mediaManana: "",
    almuerzo: "",
    mediaTarde: "",
    cena: "",
  });

  const setHora = (key: keyof typeof horas, val: string) =>
    setHoras((prev) => ({ ...prev, [key]: val }));

  const calcularCalorias = (itemComida: ItemComida) => {
    if (itemComida.tipo === 'alimento') {
      const datosAlimento = itemComida.item as Alimento;
      return (itemComida.cantidad_gramos * datosAlimento.kcal_100g) / 100;
    } else {
      return (itemComida.item as import("../types").PlatoTipico).macros_totales?.kcal || 0;
    }
  };

  const renderizarSeccion = (
    titulo: string,
    items: ItemComida[],
    seccion: "desayuno" | "almuerzo" | "cena",
    colorClase: string,
    bgClase: string,
    horaKey: keyof typeof horas,
    placeholder: string,
  ) => {
    const caloriasTotales = items.reduce((suma, item) => suma + calcularCalorias(item), 0);

    return (
      <div className={`mb-4 p-4 rounded-xl shadow-sm border border-gray-100 ${bgClase}`}>
        <div className="flex justify-between items-center mb-3 border-b border-white/40 pb-2">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <h3 className={`text-base font-bold flex items-center gap-1.5 shrink-0 ${colorClase}`}>
              {titulo}
            </h3>
            <input
              type="text"
              value={horas[horaKey]}
              onChange={(e) => setHora(horaKey, e.target.value)}
              placeholder={placeholder}
              className="text-xs text-slate-400 bg-transparent border-b border-slate-200 focus:outline-none focus:border-emerald-500 focus:text-slate-600 w-36 transition-colors"
            />
          </div>
          <span className="text-xs font-bold bg-white/70 px-2 py-1 rounded shadow-sm text-gray-800 shrink-0">
            🔥 {caloriasTotales.toFixed(0)} kcal
          </span>
        </div>

        {items.length === 0 ? (
          <p className="text-xs text-gray-500 italic text-center p-4 border-2 border-dashed border-gray-300 rounded-lg bg-white/50">
            Aún no has agregado alimentos aquí. Arrastra o selecciona desde el buscador.
          </p>
        ) : (
          <ul className="space-y-2">
            {items.map((item) => (
              <li key={item.id_unico} className="flex justify-between items-center p-2 bg-white rounded-lg shadow-sm border border-gray-50 hover:shadow-md transition">
                <div className="flex-1">
                  <p className="font-semibold text-gray-800 text-sm">{item.item.nombre}</p>
                  <p className="text-[10px] text-gray-500 mt-0.5">
                    {item.tipo === 'alimento'
                      ? <span className="text-gray-600 font-medium">{item.cantidad_gramos}g</span>
                      : <span className="text-orange-500 font-medium text-[8px] uppercase tracking-wider">PLATILLO</span>}
                    {item.tipo === 'alimento' && ` (Medida: ${item.medida_seleccionada?.unidad})`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-gray-700 bg-gray-100 px-2 py-0.5 rounded">{calcularCalorias(item).toFixed(0)} kcal</span>
                  <button
                    onClick={() => onEliminarItem(item.id_unico, seccion)}
                    className="text-red-400 font-bold hover:text-white hover:bg-red-500 w-6 h-6 rounded flex items-center justify-center transition shadow-sm text-xs"
                    title="Eliminar alimento de la lista"
                  >
                    ✕
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  return (
    <div className="h-full overflow-y-auto pr-2 custom-scrollbar">

      <div className="mb-6">
        <div className="flex items-start gap-3">
          <div className="bg-emerald-600 text-white w-9 h-9 rounded-xl flex items-center justify-center text-base shadow-sm shrink-0">
            📚
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-800 leading-tight">
              Biblioteca Nutricional Nutrisana
            </h2>
            <p className="text-[11px] text-slate-400 font-medium mt-0.5 leading-snug">
              Base de datos global de ingredientes, equivalencias y plantillas maestras para la IA clínica.
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-end bg-slate-100 p-4 rounded-xl border border-slate-200 mb-6 shadow-sm">
        <div className="flex-1 w-full">
          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Plantilla Base</label>
          <select
            className="w-full bg-white border border-slate-300 text-slate-700 py-2 px-3 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 transition-all font-medium"
            value={plantillaSeleccionada}
            onChange={(e) => onSetPlantilla(e.target.value)}
          >
            <option value="" disabled>-- Seleccionar --</option>
            {/* 🌟 MENÚ DINÁMICO DESDE SUPABASE */}
            {plantillasDB.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre} ({p.objetivoCalorico} kcal)
              </option>
            ))}
          </select>
        </div>
        <button
          onClick={onGenerar}
          className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2.5 rounded-lg font-black text-xs uppercase tracking-widest flex items-center gap-1.5 transition-all shadow-md active:scale-95 whitespace-nowrap"
        >
          <Sparkles className="w-3.5 h-3.5" /> Cargar Plantilla
        </button>
      </div>

      {menuDelDia.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-10">
          {menuDelDia.map((meal: MealOutput, idx: number) => (
            <MealCard
              key={idx}
              title={meal.titulo}
              icon={meal.titulo === 'Desayuno' ? '🍳' : meal.titulo === 'Almuerzo' ? '🥘' : meal.titulo === 'Cena' ? '🥗' : '🥣'}
              time={meal.hora}
              foods={meal.alimentos}
              macros={meal.macros}
            />
          ))}

          <div className="sm:col-span-2 py-8 flex flex-col items-center justify-center bg-blue-50/30 rounded-2xl border-2 border-dashed border-blue-100">
            <Sparkles className="w-6 h-6 text-blue-400 mb-2" />
            <p className="text-xs font-bold text-blue-600 uppercase tracking-tighter">Dieta Generada Matemáticamente</p>
          </div>
        </div>
      ) : (
        <>
          {renderizarSeccion("Desayuno", desayuno, "desayuno", "text-amber-700", "bg-amber-50/40", "desayuno", "Ej. 07:00 - 08:00 am")}
          {renderizarSeccion("Media Mañana", [], "desayuno", "text-orange-600", "bg-orange-50/40", "mediaManana", "Ej. 10:30 am")}
          {renderizarSeccion("Almuerzo", almuerzo, "almuerzo", "text-emerald-700", "bg-emerald-50/40", "almuerzo", "Ej. 01:00 - 02:00 pm")}
          {renderizarSeccion("Media Tarde", [], "cena", "text-sky-700", "bg-sky-50/40", "mediaTarde", "Ej. 04:00 pm")}
          {renderizarSeccion("Cena", cena, "cena", "text-indigo-700", "bg-indigo-50/40", "cena", "Ej. 07:00 - 08:00 pm")}
        </>
      )}
    </div>
  );
}
