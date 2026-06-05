import React, { useState } from 'react';
import { X, Search, Plus } from 'lucide-react';
import { foodDatabase } from '../lib/dietEngine';

interface AddCustomFoodModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (newFood: { id?: string, nombre: string, cantidad: number, unidad: string, kcal?: number, prot?: number, carb?: number, fat?: number }) => void;
}

const AddCustomFoodModal: React.FC<AddCustomFoodModalProps> = ({ isOpen, onClose, onAdd }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isManual, setIsManual] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  
  // Formulario Manual
  const [manualFood, setManualFood] = useState({
    nombre: '',
    cantidad: 100,
    kcal: 0,
    prot: 0,
    carb: 0,
    fat: 0
  });

  if (!isOpen) return null;

  const filteredDB = foodDatabase.filter(f => 
    f.name.toLowerCase().includes(searchTerm.toLowerCase())
  ).slice(0, 5);

  const handleAddManual = () => {
    if (!manualFood.nombre) {
      setErrorMsg('Ponle un nombre al alimento');
      return;
    }
    setErrorMsg("");
    onAdd({ ...manualFood, unidad: 'gr' });
    onClose();
    // Reset
    setIsManual(false);
    setManualFood({ nombre: '', cantidad: 100, kcal: 0, prot: 0, carb: 0, fat: 0 });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-100">
         <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <div>
            <h3 className="text-xl font-black text-slate-800 tracking-tight">Añadir Alimento</h3>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Busca en la base o ingresa manual</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white rounded-xl transition-all shadow-sm">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {!isManual ? (
            <>
              {/* Buscador */}
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input 
                  type="text"
                  placeholder="Buscar en la base de datos (ej: Pollo, Avena...)"
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 border-none rounded-2xl text-sm font-bold placeholder:text-slate-300 focus:ring-2 focus:ring-blue-500 transition-all"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              {/* Resultados Rápidos */}
              <div className="space-y-2">
                {filteredDB.map(food => (
                  <button
                    key={food.id}
                    onClick={() => {
                        onAdd({ id: food.id, nombre: food.name, cantidad: 100, unidad: 'gr' });
                        onClose();
                        setSearchTerm('');
                    }}
                    className="w-full flex items-center justify-between p-3 border border-slate-100 rounded-xl hover:border-emerald-500 hover:bg-emerald-50/50 transition-all text-left group"
                  >
                    <span className="text-sm font-black text-slate-700">{food.name}</span>
                    <Plus className="w-4 h-4 text-emerald-500 group-hover:scale-125 transition-transform" />
                  </button>
                ))}
              </div>

              <button 
                onClick={() => setIsManual(true)}
                className="w-full py-4 border-2 border-dashed border-slate-100 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-400 hover:border-blue-200 hover:text-blue-500 hover:bg-blue-50/30 transition-all"
              >
                ¿No está? Ingreso Manual / Suplemento
              </button>
            </>
          ) : (
            <div className="space-y-4 animate-in slide-in-from-right-4 duration-300">
                {errorMsg && (
                  <div className="bg-red-50 text-red-600 border border-red-200 p-3 rounded-xl text-sm font-bold animate-in fade-in duration-200">
                    ⚠️ {errorMsg}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nombre</label>
                        <input 
                            type="text" 
                            className="w-full px-4 py-2 bg-slate-50 border-none rounded-xl text-sm font-bold focus:ring-2 focus:ring-blue-500"
                            value={manualFood.nombre}
                            onChange={(e) => setManualFood({...manualFood, nombre: e.target.value})}
                        />
                    </div>
                    <div>
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Gramos</label>
                        <input type="number" className="w-full px-4 py-2 bg-slate-50 border-none rounded-xl text-sm font-bold focus:ring-2 focus:ring-blue-500" value={manualFood.cantidad} onChange={(e) => setManualFood({...manualFood, cantidad: Number(e.target.value)})}/>
                    </div>
                    <div>
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Calorías (kcal)</label>
                        <input type="number" className="w-full px-4 py-2 bg-slate-50 border-none rounded-xl text-sm font-bold focus:ring-2 focus:ring-blue-500" value={manualFood.kcal} onChange={(e) => setManualFood({...manualFood, kcal: Number(e.target.value)})}/>
                    </div>
                    <div className="col-span-2 grid grid-cols-3 gap-2">
                        <div>
                            <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Prot (g)</label>
                            <input type="number" className="w-full px-3 py-2 bg-slate-50 border-none rounded-xl text-xs font-bold focus:ring-2 focus:ring-blue-500" value={manualFood.prot} onChange={(e) => setManualFood({...manualFood, prot: Number(e.target.value)})}/>
                        </div>
                        <div>
                            <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Carb (g)</label>
                            <input type="number" className="w-full px-3 py-2 bg-slate-50 border-none rounded-xl text-xs font-bold focus:ring-2 focus:ring-blue-500" value={manualFood.carb} onChange={(e) => setManualFood({...manualFood, carb: Number(e.target.value)})}/>
                        </div>
                        <div>
                            <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Gras (g)</label>
                            <input type="number" className="w-full px-3 py-2 bg-slate-50 border-none rounded-xl text-xs font-bold focus:ring-2 focus:ring-blue-500" value={manualFood.fat} onChange={(e) => setManualFood({...manualFood, fat: Number(e.target.value)})}/>
                        </div>
                    </div>
                </div>
                
                <div className="flex gap-2 pt-2">
                    <button onClick={() => setIsManual(false)} className="flex-1 py-4 bg-slate-100 text-slate-500 rounded-2xl font-black uppercase text-[10px] tracking-widest">Atrás</button>
                    <button onClick={handleAddManual} className="flex-[2] py-4 bg-blue-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-lg shadow-blue-200 flex items-center justify-center gap-2">
                        <Plus className="w-4 h-4" /> Añadir Alimento
                    </button>
                </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AddCustomFoodModal;
