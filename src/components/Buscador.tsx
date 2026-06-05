"use client";

import { useState, useMemo } from "react";
import { alimentos_base, medidas_caseras } from "../data/mockData";
import { Alimento, MedidaCasera, ItemComida } from "../types";
import { Plus, Search } from "lucide-react";
import ModalNuevoIngrediente, { type NuevoIngredienteData } from "./ModalNuevoIngrediente";

// ─── Tipos extendidos de datos───────────────────────────────────────────────
interface AlimentoConTags {
  id:            string;
  nombre:        string;
  categoria:     string;
  kcal_100g:     number;
  proteinas_100g?: number;
  carbs_100g?:   number;
  grasas_100g?:  number;
  tags:          string[];
}

// ─── Tags estáticos sobre alimentos_base (gastronomía peruana) ───────────────
const TAGS_BASE: Record<string, string[]> = {
  a1: ["Almuerzo", "Cena", "Carbo Complejo"],                          // Papa Amarilla
  a2: ["Almuerzo", "Cena", "Carbo Complejo", "Alto en Proteína"],     // Quinua
  a3: ["Almuerzo", "Cena", "Alto en Proteína", "Grasas Saludables"],  // Pescado Bonito
  a4: ["Almuerzo", "Cena", "Alto en Proteína"],                       // Pechuga de Pollo
  a5: ["Almuerzo", "Cena", "Carbo Complejo", "Bajo IG"],              // Camote
  a6: ["Almuerzo", "Carbo Complejo"],                                  // Arroz Blanco
  a7: ["Almuerzo", "Cena", "General"],                                 // Ají Amarillo
  a8: ["Almuerzo", "Cena", "Alto en Proteína", "Carbo Complejo"],     // Lentejitas
};

// ─── Datos enriquecidos fusionando base + tags ───────────────────────────────
const alimentosEnriquecidos: AlimentoConTags[] = alimentos_base.map((a) => ({
  ...a,
  tags: TAGS_BASE[a.id] || ["General"],
}));

// ─── Filtros por momento del día ─────────────────────────────────────────────
const FILTROS_DIA = [
  { label: "Todos",       emoji: "🔍", tag: null           },
  { label: "Desayuno",    emoji: "🌞", tag: "Desayuno"     },
  { label: "Media Mañana",emoji: "🍎", tag: "Media Mañana" },
  { label: "Almuerzo",    emoji: "🍲", tag: "Almuerzo"     },
  { label: "Media Tarde", emoji: "🫐", tag: "Media Tarde"  },
  { label: "Cena",        emoji: "🌙", tag: "Cena"         },
] as const;

// ─── Props ────────────────────────────────────────────────────────────────────
interface BuscadorProps {
  onAgregarItem: (item: ItemComida, seccion: "desayuno" | "almuerzo" | "cena") => void;
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENTE PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
export default function Buscador({ onAgregarItem }: BuscadorProps) {
  const [textoBusqueda,   setTextoBusqueda]   = useState("");
  const [filtroActivo,    setFiltroActivo]    = useState<string | null>(null);
  const [alimentoExpandido, setAlimentoExpandido] = useState<string | null>(null);
  const [medidaElegidaId, setMedidaElegidaId] = useState<string>("");
  const [cantidadMedida,  setCantidadMedida]  = useState<number>(1);
  const [catalogo,        setCatalogo]        = useState<AlimentoConTags[]>(alimentosEnriquecidos);
  const [mostrarModal,    setMostrarModal]    = useState(false);

  // ── Filtrado inteligente con orden por relevancia de tag ─────────────────
  const alimentosFiltrados = useMemo(() => {
    const texto  = textoBusqueda.toLowerCase();
    const filtro = filtroActivo;

    // 1. Filtrar por texto
    let lista = catalogo.filter((a) =>
      a.nombre.toLowerCase().includes(texto)
    );

    // 2. Si hay filtro de momento, ordenar: con tag primero, luego el resto
    if (filtro) {
      const conTag    = lista.filter((a) => a.tags.includes(filtro));
      const sinTag    = lista.filter((a) => !a.tags.includes(filtro));
      lista = [...conTag, ...sinTag];
    }

    return lista;
  }, [catalogo, textoBusqueda, filtroActivo]);

  // ── Agregar ingrediente personalizado al catálogo local ──────────────────
  const handleGuardarNuevoIngrediente = (data: NuevoIngredienteData) => {
    setCatalogo((prev) => [
      {
        id:            data.id,
        nombre:        data.nombre,
        categoria:     data.categoria,
        kcal_100g:     data.kcal_100g,
        proteinas_100g: data.proteinas_100g,
        carbs_100g:    data.carbs_100g,
        grasas_100g:   data.grasas_100g,
        tags:          data.tags,
      },
      ...prev,
    ]);
    setMostrarModal(false);
  };

  // ── Agregar al plan ───────────────────────────────────────────────────────
  const manejarAgregarAlimento = (
    alimento: AlimentoConTags,
    seccion: "desayuno" | "almuerzo" | "cena"
  ) => {
    const medida = medidas_caseras.find((m) => m.id === medidaElegidaId);
    if (!medida) return;

    const gramosTotales = cantidadMedida * medida.equivalencia_gramos;

    const nuevoItem: ItemComida = {
      id_unico:           Math.random().toString(36).substring(7),
      tipo:               "alimento",
      item:               alimento as unknown as Alimento,
      cantidad_gramos:    gramosTotales,
      medida_seleccionada: medida,
    };

    onAgregarItem(nuevoItem, seccion);
    setAlimentoExpandido(null);
  };

  return (
    <>
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 h-full flex flex-col overflow-hidden">

        {/* ── HEADER ── */}
        <div className="p-4 border-b border-slate-100 shrink-0">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-black text-slate-800">
              🥗 Catálogo de Ingredientes
            </h2>
            <button
              id="btn-abrir-smart-add"
              onClick={() => setMostrarModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm transition active:scale-95"
              title="Agregar ingrediente personalizado"
            >
              <Plus className="w-3.5 h-3.5" /> Nuevo
            </button>
          </div>

          {/* Buscador */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar: Quinua, Palta, Pollo..."
              className="w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 transition bg-slate-50"
              value={textoBusqueda}
              onChange={(e) => setTextoBusqueda(e.target.value)}
            />
          </div>
        </div>

        {/* ── FILTROS POR MOMENTO DEL DÍA (Misión 4) ── */}
        <div className="flex flex-wrap gap-1.5 px-4 py-2.5 border-b border-slate-100 shrink-0">
          {FILTROS_DIA.map(({ label, emoji, tag }) => {
            const activo = filtroActivo === tag;
            return (
              <button
                key={label}
                onClick={() => setFiltroActivo(activo ? null : tag)}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-black border whitespace-nowrap transition-all duration-150 active:scale-95 ${
                  activo
                    ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                    : "bg-white text-slate-500 border-slate-200 hover:border-emerald-300 hover:text-emerald-700"
                }`}
              >
                <span>{emoji}</span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* ── LISTA DE INGREDIENTES ── */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5 custom-scrollbar">

          {/* Indicador de filtro activo */}
          {filtroActivo && (
            <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest px-1 pb-1">
              ✦ Mostrando primero: {filtroActivo}
            </p>
          )}

          {alimentosFiltrados.length === 0 && (
            <div className="text-center py-8 text-slate-400">
              <p className="text-3xl mb-2">🔍</p>
              <p className="text-sm font-medium">No hay ingredientes con ese nombre.</p>
              <button
                onClick={() => setMostrarModal(true)}
                className="mt-3 text-xs font-bold text-emerald-600 hover:underline"
              >
                + Agregar "{textoBusqueda}"
              </button>
            </div>
          )}

          {alimentosFiltrados.map((alimento) => {
            const esPrioritario = filtroActivo && alimento.tags.includes(filtroActivo);
            return (
              <div
                key={alimento.id}
                className={`border rounded-xl transition-all duration-200 overflow-hidden ${
                  esPrioritario
                    ? "border-emerald-200 bg-emerald-50/40"
                    : "border-slate-100 bg-white"
                }`}
              >
                {/* Cabecera del alimento */}
                <div
                  className="flex justify-between items-center p-3 cursor-pointer hover:bg-slate-50 transition"
                  onClick={() => {
                    if (alimentoExpandido === alimento.id) {
                      setAlimentoExpandido(null);
                    } else {
                      setAlimentoExpandido(alimento.id);
                      const primeraMedida = medidas_caseras.find(
                        (m) => m.id_alimento === alimento.id
                      );
                      setMedidaElegidaId(primeraMedida?.id || "");
                      setCantidadMedida(1);
                    }
                  }}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-sm text-slate-800 truncate">
                        {alimento.nombre}
                      </p>
                      {esPrioritario && (
                        <span className="text-[8px] font-black text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded-full uppercase tracking-wide shrink-0">
                          ✦ Ideal
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400 font-medium">
                      {alimento.kcal_100g} kcal · {alimento.categoria}
                    </p>
                    {/* Tags mini */}
                    <div className="flex flex-wrap gap-1 mt-1">
                      {alimento.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="text-[8px] font-bold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <span className="text-emerald-500 font-black text-lg ml-2">
                    {alimentoExpandido === alimento.id ? "−" : "+"}
                  </span>
                </div>

                {/* Panel expandido */}
                {alimentoExpandido === alimento.id && (
                  <div className="mx-3 mb-3 bg-slate-50 border border-slate-100 rounded-xl p-3 animate-in slide-in-from-top-2 duration-200">
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">
                      Elegir cantidad:
                    </label>
                    <div className="flex gap-2 mb-3">
                      <input
                        type="number"
                        min="0.5"
                        step="0.5"
                        value={cantidadMedida}
                        onChange={(e) => setCantidadMedida(Number(e.target.value))}
                        className="w-16 border border-slate-200 rounded-lg p-1.5 text-sm text-center font-bold bg-white focus:outline-none focus:border-emerald-400"
                      />
                      <select
                        value={medidaElegidaId}
                        onChange={(e) => setMedidaElegidaId(e.target.value)}
                        className="flex-1 border border-slate-200 rounded-lg p-1.5 text-xs text-slate-700 bg-white focus:outline-none focus:border-emerald-400"
                      >
                        {medidas_caseras
                          .filter((m) => m.id_alimento === alimento.id)
                          .map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.unidad} ({m.equivalencia_gramos}g)
                            </option>
                          ))}
                        {medidas_caseras.filter((m) => m.id_alimento === alimento.id).length === 0 && (
                          <option value="">Sin medidas definidas</option>
                        )}
                      </select>
                    </div>

                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">
                      Agregar a comida:
                    </p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(["desayuno", "almuerzo", "cena"] as const).map((sec) => {
                        const COLORS: Record<string, string> = {
                          desayuno: "bg-amber-100 text-amber-700 hover:bg-amber-200 border-amber-200",
                          almuerzo: "bg-emerald-100 text-emerald-700 hover:bg-emerald-200 border-emerald-200",
                          cena:     "bg-indigo-100 text-indigo-700 hover:bg-indigo-200 border-indigo-200",
                        };
                        return (
                          <button
                            key={sec}
                            disabled={!medidaElegidaId}
                            onClick={() => manejarAgregarAlimento(alimento, sec)}
                            className={`border font-bold text-xs py-2 rounded-lg transition active:scale-95 disabled:opacity-40 ${COLORS[sec]}`}
                          >
                            {sec.charAt(0).toUpperCase() + sec.slice(1)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* ── FOOTER CONTADOR ── */}
        <div className="px-4 py-2.5 border-t border-slate-100 shrink-0 bg-slate-50/80">
          <p className="text-[10px] text-slate-400 font-bold text-center">
            {alimentosFiltrados.length} de {catalogo.length} ingredientes
            {filtroActivo ? ` · Filtro: ${filtroActivo}` : ""}
          </p>
        </div>
      </div>

      {/* Modal Smart Add */}
      {mostrarModal && (
        <ModalNuevoIngrediente
          onGuardar={handleGuardarNuevoIngrediente}
          onCancelar={() => setMostrarModal(false)}
        />
      )}
    </>
  );
}
