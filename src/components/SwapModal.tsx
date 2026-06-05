"use client";

import React, { useState, useEffect } from 'react';
import { X, RefreshCw, Search, ArrowRight, Zap } from 'lucide-react';
import { generarOpcionesSwapAction } from '../actions/swap.actions';

// 🌟 AQUÍ ESTÁ LA MAGIA: Adaptamos la interfaz EXACTAMENTE a lo que envía tu GeneradorDietasView
interface SwapModalProps {
  isOpen: boolean;
  onClose: () => void;
  mealKey: string;
  itemToReplace: {
    id?: string;
    nombre: string;
    cantidad: string | number;
    unidad: string;
  } | null;
  onSelectAlternative: (newFood: { nombre: string; cantidad: string | number; unidad: string; id?: string }) => void;
}

export default function SwapModal({
  isOpen,
  onClose,
  mealKey,
  itemToReplace,
  onSelectAlternative
}: SwapModalProps) {
  const [opciones, setOpciones] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [busquedaManual, setBusquedaManual] = useState("");

  const fetchOpciones = async (busqueda?: string) => {
    // Si por alguna razón no hay alimento seleccionado, abortamos
    if (!itemToReplace) return;

    setLoading(true);
    // Llamada a nuestro Cerebro de IA usando los datos de itemToReplace
    const res = await generarOpcionesSwapAction(
      itemToReplace.nombre,
      itemToReplace.cantidad,
      itemToReplace.unidad,
      busqueda
    );
    if (res.success && res.data) {
      setOpciones(res.data);
    }
    setLoading(false);
  };

  // Disparar la búsqueda automática al abrir el modal o cambiar de alimento
  useEffect(() => {
    if (isOpen && itemToReplace) {
      setOpciones([]);
      setBusquedaManual("");
      fetchOpciones();
    }
  }, [isOpen, itemToReplace]);

  const handleManualSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (busquedaManual.trim() !== "") {
      fetchOpciones(busquedaManual);
    }
  };

  // Si no está abierto o no hay item, no renderizamos nada
  if (!isOpen || !itemToReplace) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden flex flex-col">

        {/* CABECERA */}
        <div className="bg-slate-50 border-b border-slate-100 p-6 flex justify-between items-center">
          <div>
            <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <RefreshCw size={20} className="text-indigo-600" />
              Intercambio Inteligente
            </h2>
            <p className="text-sm text-slate-500 font-medium mt-1">
              Reemplazando: <span className="text-slate-800 font-bold bg-white px-2 py-0.5 rounded border shadow-sm">{itemToReplace.cantidad} {itemToReplace.unidad} de {itemToReplace.nombre}</span>
            </p>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors">
            <X size={24} />
          </button>
        </div>

        {/* CUERPO - RESULTADOS */}
        <div className="p-6 flex-1 overflow-y-auto max-h-[50vh]">
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="animate-pulse bg-slate-100 rounded-2xl h-24 w-full border border-slate-200"></div>
              ))}
              <p className="text-center text-sm text-slate-400 font-medium animate-pulse mt-4 flex items-center justify-center gap-2">
                <Zap size={16} className="text-amber-500" /> Calculando macros equivalentes...
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Opciones Sugeridas</p>
              {opciones.map((opc, idx) => (
                <div key={idx} className="group border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/30 p-4 rounded-2xl transition-all flex flex-col gap-3">
                  <div className="flex justify-between items-start gap-4">
                    <div>
                      <h3 className="font-bold text-slate-800 text-base">{opc.nombre}</h3>
                      <p className="text-sm font-black text-indigo-600">{opc.cantidad} {opc.unidad}</p>
                    </div>
                    <button
                      // 🌟 AQUÍ ENVIAMOS EL OBJETO EXACTO QUE ESPERA TU VISTA
                      onClick={() => onSelectAlternative({
                        id: itemToReplace.id, // Mantenemos el ID original si existe para que no se rompa tu mapeo
                        nombre: opc.nombre,
                        cantidad: opc.cantidad,
                        unidad: opc.unidad
                      })}
                      className="bg-slate-900 hover:bg-indigo-600 text-white text-sm font-bold px-4 py-2 rounded-xl transition-colors flex items-center gap-2 shrink-0"
                    >
                      Elegir <ArrowRight size={16} />
                    </button>
                  </div>
                  <div className="bg-slate-50 text-slate-500 text-xs font-medium p-2.5 rounded-lg border border-slate-100 flex items-start gap-2">
                    <span className="text-emerald-500 mt-0.5">💡</span> {opc.razon_nutricional}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* PIE - BUSCADOR MANUAL */}
        <div className="p-6 bg-slate-50 border-t border-slate-100">
          <form onSubmit={handleManualSearch} className="relative">
            <p className="text-xs font-bold text-slate-500 mb-2">¿Quieres un alimento específico?</p>
            <div className="flex relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Search size={18} className="text-slate-400" />
              </div>
              <input
                type="text"
                value={busquedaManual}
                onChange={(e) => setBusquedaManual(e.target.value)}
                placeholder="Ej: Camote, Tarwi, Avena..."
                className="w-full pl-11 pr-24 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all shadow-sm"
              />
              <button
                type="submit"
                disabled={loading || busquedaManual.trim() === ""}
                className="absolute right-1.5 top-1.5 bottom-1.5 bg-indigo-100 text-indigo-700 hover:bg-indigo-200 font-bold text-xs px-4 rounded-lg transition-colors disabled:opacity-50"
              >
                Calcular
              </button>
            </div>
          </form>
        </div>

      </div>
    </div>
  );
}
