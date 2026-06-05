import React from 'react';
import { Clock, Plus, RefreshCw, Trash2 } from 'lucide-react';

export interface FoodItem {
  id?: string;
  nombre: string;
  cantidad: number | string;
  unidad: string;
}

export interface MealCardProps {
  title: string;
  icon: React.ReactNode;
  time: string;
  foods: FoodItem[];
  macros: {
    calorias: number;
    prot: number;
    carb: number;
    gras: number;
  };
  onSwapFood?: (index: number) => void;
  onAddFood?: () => void;
}

const MealCard: React.FC<MealCardProps> = ({ title, icon, time, foods, macros, onSwapFood, onAddFood }) => {
  return (
    <div className="w-full bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col transition-all hover:shadow-md animate-in fade-in slide-in-from-bottom-2 duration-500">
      {/* Cabecera de la Comida */}
      <div className="flex flex-row justify-between items-center border-b pb-3 mb-4">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{icon}</span>
          <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
            <h3 className="text-slate-800 font-black tracking-wide uppercase text-sm">
              {title}
            </h3>
            <div className="flex items-center gap-1 bg-slate-50 px-2 py-0.5 rounded-full border border-slate-100 w-fit">
              <Clock className="w-3 h-3 text-slate-400" />
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tight">
                {time}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="bg-orange-50 text-orange-700 font-bold px-3 py-1 rounded-md text-sm flex items-center justify-center">
            {macros.calorias} kcal
          </div>
          <div className="hidden md:flex gap-4 border-l border-slate-100 pl-4">
            <div className="flex flex-col items-end">
              <span className="text-[8px] font-black text-slate-400 uppercase leading-none mb-1">Proteína</span>
              <span className="text-xs font-black text-slate-700">{macros.prot}g</span>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-[8px] font-black text-slate-400 uppercase leading-none mb-1">Carbo</span>
              <span className="text-xs font-black text-slate-700">{macros.carb}g</span>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-[8px] font-black text-slate-400 uppercase leading-none mb-1">Grasa</span>
              <span className="text-xs font-black text-slate-700">{macros.gras}g</span>
            </div>
          </div>
        </div>
      </div>

      {/* Lista de Alimentos (Escudo de protección aplicado) */}
      <div className="flex flex-col mt-2">
        {(foods || []).map((food, idx) => (
          <div key={idx} className="group flex flex-row items-center gap-4 py-3 border-b border-slate-100 last:border-0 hover:bg-slate-50/50 transition-all px-2 md:px-4">
            {/* Cantidad */}
            <div className="text-slate-500 font-mono text-xs bg-slate-50 border border-slate-100 px-2 py-1 rounded flex-shrink-0 text-center min-w-[70px]">
              {food.cantidad} {food.unidad.substring(0, 3).toUpperCase()}
            </div>

            {/* Nombre del Alimento */}
            <div className="flex-1 min-w-0">
              <p className="font-bold text-slate-700 text-sm truncate group-hover:text-blue-700 transition-colors">
                {food.nombre}
              </p>
            </div>

            {/* Acciones */}
            {onSwapFood && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onSwapFood(idx)}
                  className="flex items-center gap-2 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg text-[10px] font-black hover:bg-blue-600 hover:text-white transition-all opacity-0 group-hover:opacity-100 shadow-sm"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span className="hidden sm:inline">SWAP</span>
                </button>
                <button className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        ))}

        {/* Botón Añadir */}
        {onAddFood && (
          <button
            onClick={onAddFood}
            className="flex items-center justify-center gap-2 border-2 border-dashed border-slate-100 rounded-xl py-3 text-slate-400 hover:border-blue-200 hover:text-blue-500 hover:bg-blue-50/30 transition-all text-[10px] font-black uppercase tracking-widest mt-2"
          >
            <Plus className="w-4 h-4" />
            Añadir Alimento Personalizado
          </button>
        )}
      </div>
    </div>
  );
};

export default MealCard;
