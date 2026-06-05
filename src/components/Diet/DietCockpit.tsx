"use client";

import React, { useState, useMemo, useEffect } from "react";
import { DietEngineResult, ExchangeGroupConfig } from "@/lib/minsa_engine";
import { Plus, Minus, Activity, Droplet, Flame, Wheat, CheckCircle2, AlertCircle, Info, Download, FileText } from "lucide-react";
import { PDFDownloadLink } from "@react-pdf/renderer";
import PlanNutricionalPDF from "@/components/PDF/PlanNutricionalPDF";

export interface DietCockpitProps {
  initialResult: DietEngineResult;
  availableGroups: ExchangeGroupConfig[];
  targetCalories: number;
}

export default function DietCockpit({ initialResult, availableGroups, targetCalories }: DietCockpitProps) {
  // 1. HYDRATION STATE (Para prevención de errores de SSR con react-pdf)
  const [isClient, setIsClient] = useState(false);
  useEffect(() => {
    setIsClient(true);
  }, []);

  // 2. INICIALIZACIÓN DE ESTADO (Cockpit)
  const [portions, setPortions] = useState<Record<string, number>>(() => {
    const state: Record<string, number> = {};
    availableGroups.forEach(g => { state[g.id] = 0; });
    initialResult.distribution.forEach(d => {
      if (state[d.groupId] !== undefined) {
        state[d.groupId] = d.portions;
      }
    });
    return state;
  });

  // 3. RECÁLCULO DINÁMICO (Memoization Front-End)
  const currentTotals = useMemo(() => {
    let kcal = 0, prot = 0, carbs = 0, fat = 0;
    Object.entries(portions).forEach(([id, amt]) => {
      const g = availableGroups.find(x => x.id === id);
      if (g && amt > 0) {
        kcal += g.baseKcal * amt;
        prot += g.baseProtein * amt;
        carbs += g.baseCarbs * amt;
        fat += g.baseFat * amt;
      }
    });
    return {
      kcal: Number(kcal.toFixed(1)),
      prot: Number(prot.toFixed(1)),
      carbs: Number(carbs.toFixed(1)),
      fat: Number(fat.toFixed(1))
    };
  }, [portions, availableGroups]);

  // 4. INTERACTIVIDAD DE AJUSTE MANUAL
  const handleAdjust = (groupId: string, delta: number) => {
    setPortions(prev => {
      const current = prev[groupId] || 0;
      const next = Math.max(0, Number((current + delta).toFixed(1)));
      return { ...prev, [groupId]: next };
    });
  };

  // 5. RENDIMIENTO VISUAL Y MÉTRICAS
  const kcalDelta = currentTotals.kcal - targetCalories;
  const rawProgress = (currentTotals.kcal / targetCalories) * 100;
  const progressPercent = Math.min(100, Math.max(0, rawProgress));

  // Diagnóstico Rápido
  const isOptimal = Math.abs(kcalDelta) <= 50;
  const isUnder = kcalDelta < -50;
  
  const statusConfig = isOptimal 
    ? { color: "text-emerald-500", bg: "bg-emerald-500", lightBg: "bg-emerald-50", icon: <CheckCircle2 className="w-5 h-5" />, label: "Óptimo" }
    : isUnder 
      ? { color: "text-amber-500", bg: "bg-amber-500", lightBg: "bg-amber-50", icon: <Info className="w-5 h-5" />, label: "Déficit Mayor a 50 Kcal" }
      : { color: "text-rose-500", bg: "bg-rose-500", lightBg: "bg-rose-50", icon: <AlertCircle className="w-5 h-5" />, label: "Excedente Mayor a 50 Kcal" };

  // Agrupador de Categorías para el UI List
  const CATEGORY_MAP: Record<string, { title: string, icon: React.ReactNode, color: string }> = {
    PROTEIN: { title: "Proteínas", icon: <Activity className="w-4 h-4 text-emerald-500" />, color: "border-emerald-100 bg-emerald-50/30" },
    FAT: { title: "Grasas", icon: <Droplet className="w-4 h-4 text-amber-500" />, color: "border-amber-100 bg-amber-50/30" },
    CARB: { title: "Cereales y Tubérculos", icon: <Wheat className="w-4 h-4 text-orange-500" />, color: "border-orange-100 bg-orange-50/30" },
    VEGETABLE: { title: "Vegetales (Fibra)", icon: <Flame className="w-4 h-4 text-green-500" />, color: "border-green-100 bg-green-50/30" },
  };

  const groupedItems = availableGroups.reduce((acc, curr) => {
    if (!acc[curr.category]) acc[curr.category] = [];
    acc[curr.category].push(curr);
    return acc;
  }, {} as Record<string, ExchangeGroupConfig[]>);

  // 6. GENERACIÓN DEL PAYLOAD PARA EL PDF DÍNAMICO
  const pdfPortions = Object.entries(portions)
    .filter(([_, amt]) => amt > 0)
    .map(([id, amt]) => {
      const g = availableGroups.find(x => x.id === id);
      return {
        groupName: g?.name || "Grupo Indefinido",
        portions: amt
      };
    });

  const currentDateString = new Date().toLocaleDateString("es-PE", { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div className="w-full bg-white rounded-3xl shadow-sm border border-slate-100 p-6 font-sans flex flex-col">
      
      {/* HEADER COCKPIT: Radar de Calorías */}
      <div className="flex flex-col md:flex-row justify-between md:items-end gap-6 mb-8">
        <div className="space-y-1">
          <h2 className="text-xl font-black text-slate-800 tracking-tight">Diet Cockpit (MINSA)</h2>
          <p className="text-sm font-medium text-slate-500 flex items-center gap-2">
            Ajuste fino de intercambios automatizados.
          </p>
        </div>

        <div className={`flex items-center gap-4 px-5 py-3 rounded-2xl border ${statusConfig.lightBg} border-transparent`}>
          <div className={statusConfig.color}>{statusConfig.icon}</div>
          <div className="flex flex-col">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Métrica Kcal</span>
            <div className="flex items-baseline gap-1">
              <span className={`text-2xl font-black tracking-tighter ${statusConfig.color}`}>
                {currentTotals.kcal}
              </span>
              <span className="text-sm font-bold text-slate-400">/ {targetCalories}</span>
            </div>
          </div>
        </div>
      </div>

      {/* METERS (Progress Bar & Macros) */}
      <div className="mb-10 space-y-4">
        <div className="flex justify-between items-center text-xs font-bold tracking-widest uppercase text-slate-400 mb-2">
          <span>{progressPercent.toFixed(0)}% Alcanzado</span>
          <span className={statusConfig.color}>{kcalDelta > 0 ? `+${Math.abs(kcalDelta).toFixed(1)} Kcal` : `${kcalDelta.toFixed(1)} Kcal`} Delta</span>
        </div>
        <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden flex">
          <div 
            className={`h-full ${statusConfig.bg} transition-all duration-500 ease-out`} 
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="grid grid-cols-3 gap-4 pt-4">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-center">
            <span className="block text-[10px] font-black tracking-widest text-emerald-500 uppercase mb-1">Proteínas</span>
            <span className="text-lg font-black text-slate-800">{currentTotals.prot}g</span>
          </div>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-center">
            <span className="block text-[10px] font-black tracking-widest text-amber-500 uppercase mb-1">Grasas</span>
            <span className="text-lg font-black text-slate-800">{currentTotals.fat}g</span>
          </div>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-center">
            <span className="block text-[10px] font-black tracking-widest text-blue-500 uppercase mb-1">Carbohidratos</span>
            <span className="text-lg font-black text-slate-800">{currentTotals.carbs}g</span>
          </div>
        </div>
      </div>

      {/* LISTA DE EDICIÓN MULTI-FACTOR */}
      <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-6 flex items-center gap-2">
        Ajuste Grupos MINSA <span className="flex-1 h-px bg-slate-100 block"></span>
      </h3>
      
      <div className="space-y-8 mb-10 flex-1">
        {(Object.keys(CATEGORY_MAP) as Array<keyof typeof CATEGORY_MAP>).map(catKey => {
          const items = groupedItems[catKey as string];
          if (!items || items.length === 0) return null;
          
          const catDef = CATEGORY_MAP[catKey as string];

          return (
            <div key={catKey as string} className="space-y-3">
              <div className="flex items-center gap-2">
                {catDef.icon}
                <span className="text-sm font-black text-slate-700">{catDef.title}</span>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {items.map(group => {
                  const val = portions[group.id] || 0;
                  return (
                    <div key={group.id} className={`flex items-center justify-between p-4 rounded-2xl border transition-all ${val > 0 ? catDef.color : 'border-slate-100 bg-white'}`}>
                      <div className="flex flex-col pr-4">
                        <span className="text-sm font-bold text-slate-800">{group.name}</span>
                        <span className="text-[10px] font-bold text-slate-400 mt-0.5">
                          1 Ración = {group.baseKcal}Kcal | P:{group.baseProtein}g  C:{group.baseCarbs}g  G:{group.baseFat}g
                        </span>
                      </div>
                      
                      <div className="flex items-center bg-white rounded-xl shadow-sm border border-slate-200">
                        <button 
                          onClick={() => handleAdjust(group.id, -0.5)}
                          disabled={val <= 0}
                          className="p-2.5 text-slate-400 hover:text-slate-700 hover:bg-slate-50 rounded-l-xl disabled:opacity-30 transition-colors"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <div className="w-12 text-center text-sm font-black text-slate-800">
                          {val.toFixed(1)}
                        </div>
                        <button 
                          onClick={() => handleAdjust(group.id, 0.5)}
                          className="p-2.5 text-slate-400 hover:text-slate-700 hover:bg-slate-50 rounded-r-xl transition-colors"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* COMPONENTE DE DESCARGA PDF PREMIUM */}
      <div className="pt-8 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 mt-auto">
        <div className="text-sm text-slate-500 font-medium">
          ¿Terminaste de calibrar la dieta?
        </div>
        
        {isClient ? (
          <PDFDownloadLink
            document={
              <PlanNutricionalPDF 
                patientName="Paciente Nutrisana"
                evalDate={currentDateString}
                totals={currentTotals}
                finalPortions={pdfPortions}
              />
            }
            fileName={`PlanNutricional_Paciente_Nutrisana.pdf`}
            className="w-full sm:w-auto"
          >
            {({ loading }: { loading: boolean }) => (
              <button 
                disabled={loading}
                className={`w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold uppercase tracking-wider text-xs transition-all
                  ${loading 
                    ? "bg-slate-100 text-slate-400 cursor-not-allowed" 
                    : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/20 hover:shadow-emerald-600/40 hover:-translate-y-0.5"
                  }`}
              >
                {loading ? (
                  <>
                    <FileText className="w-4 h-4 animate-pulse" />
                    Generando documento clínico...
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    Descargar Plan Nutricional (PDF)
                  </>
                )}
              </button>
            )}
          </PDFDownloadLink>
        ) : (
          /* Esqueleto/Fallback mientras resolvemos el isClient para evitar errores de hidratación */
          <div className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold uppercase tracking-wider text-xs bg-slate-100 text-slate-400">
             Cargando Módulo PDF...
          </div>
        )}
      </div>

    </div>
  );
}
