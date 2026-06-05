"use client";

import React, { useMemo } from "react";
import { Activity } from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid
} from 'recharts';

interface CitaConEvolucion {
  id: string;
  fechaHora: string | Date;
  sede: string;
  tipoCita: string;
  evolucion?: {
    pesoKg: number | null;
    porcentajeGrasa: number | null;
    masaMuscularKg: number | null;
    cinturaCm: number | null;
  } | null;
}

interface TablaHistorialControlesProps {
  citas: CitaConEvolucion[];
}

const DeltaVisual = ({ actual, previo, tipoBuenResultado }: { actual?: number | null, previo?: number | null, tipoBuenResultado: 'sube' | 'baja' }) => {
  if (actual == null || previo == null) return <span className="text-slate-300">-</span>;
  
  const diff = actual - previo;
  if (Math.abs(diff) < 0.1) return <span className="text-slate-400 text-[10px] font-black px-2 py-0.5 border border-slate-200 bg-slate-100 rounded-full">0.0</span>;

  const esBuenResultado = tipoBuenResultado === 'baja' ? diff < 0 : diff > 0;
  
  const icon = diff > 0 ? "↑" : "↓";
  const sign = diff > 0 ? "+" : "";
  const colorText = esBuenResultado ? "text-emerald-700" : "text-red-600";
  const colorBg = esBuenResultado ? "bg-emerald-50 border-emerald-200" : "bg-red-50 border-red-200";

  return (
    <span className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full border text-[10px] font-black ${colorText} ${colorBg} animate-in fade-in zoom-in duration-300`}>
      {icon} {sign}{diff.toFixed(1)}
    </span>
  );
};

export default function TablaHistorialControles({ citas }: TablaHistorialControlesProps) {
  if (!citas || citas.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-10 bg-white border-2 border-dashed border-slate-200 rounded-2xl">
        <div className="w-12 h-12 bg-slate-50 flex items-center justify-center rounded-2xl border border-slate-100 mb-4 shadow-sm">
          <Activity className="w-6 h-6 text-slate-300" />
        </div>
        <p className="text-slate-500 font-bold text-sm">El paciente aún no cuenta con un historial evolutivo.</p>
        <p className="text-xs text-slate-400 mt-1">Registra un nuevo control para ver la proyección aquí.</p>
      </div>
    );
  }

  // Lógica ESTRICTA: Primer Control (Base) y los Últimos 4 Controles
  const graphData = useMemo(() => {
    if (!citas || citas.length === 0) return [];
    
    // El frontend recibe citas ORDENADAS DESCENDENTE (0 es la más nueva).
    // Para la gráfica temporal necesitamos ORDEN ASCENDENTE (izquierda a derecha).
    const ascCitas = [...citas].reverse(); 
    
    const base = ascCitas[0]; // El primer control histórico
    // Si tenemos más de 5, sacamos los últimos 4. Si no, tomamos todo menos el primero para evitar duplicados.
    const ultimos = ascCitas.length > 5 ? ascCitas.slice(-4) : ascCitas.slice(1);
    
    const finalSelection = [base, ...ultimos];
    
    return finalSelection.map((c, i) => {
      const fechaObj = new Date(c.fechaHora);
      const isToday = new Date().toDateString() === fechaObj.toDateString();
      const fechaStr = isToday ? "Hoy" : fechaObj.toLocaleDateString('es-PE', { month: 'short' });
      return {
        name: i === 0 ? `Base(${fechaStr})` : fechaStr,
        peso: c.evolucion?.pesoKg ? parseFloat(c.evolucion.pesoKg.toFixed(1)) : null,
        musculo: c.evolucion?.masaMuscularKg ? parseFloat(c.evolucion.masaMuscularKg.toFixed(1)) : null,
        grasa: c.evolucion?.porcentajeGrasa ? parseFloat(c.evolucion.porcentajeGrasa.toFixed(1)) : null
      };
    });
  }, [citas]);

  // Las citas vienen ordenadas DESC. 0 es la más reciente.
  return (
    <div className="bg-white border border-slate-200 shadow-sm rounded-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="p-6 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white flex justify-between items-center">
        <div>
           <h3 className="text-sm font-black text-slate-800 flex items-center gap-3">
             <div className="p-2 bg-blue-100 rounded-lg">
                <Activity className="text-blue-600 w-4 h-4" />
             </div>
             Historial de Controles y Evolución
           </h3>
           <p className="text-[10px] uppercase font-bold text-slate-400 mt-1.5 tracking-widest pl-[44px]">Comparativa Cronológica (Descendente)</p>
        </div>
        <div className="bg-white px-4 py-1.5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-2">
           <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
           <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{citas.length} registros</span>
        </div>
      </div>
      
      {/* GRÁFICOS VISUALES */}
      {graphData.length > 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 p-6 border-b border-slate-100 bg-slate-50/30">
          {/* Gráfico 1: Peso vs Músculo */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
            <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-500"></span>
              Evolución: Peso vs Masa Muscular
            </h4>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={graphData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 900 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 900 }} axisLine={false} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', fontSize: '11px', fontWeight: '900' }}
                    itemStyle={{ fontSize: '11px', fontWeight: '900' }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '9px', fontWeight: '900', paddingTop: '10px', textTransform: 'uppercase' }} />
                  <Line type="monotone" name="Peso (kg)" dataKey="peso" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                  <Line type="monotone" name="Músculo (kg)" dataKey="musculo" stroke="#10b981" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
          
          {/* Gráfico 2: Grasa */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
            <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-orange-500"></span>
              Evolución: % Grasa Corporal
            </h4>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={graphData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 900 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 900 }} axisLine={false} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', fontSize: '11px', fontWeight: '900' }}
                    itemStyle={{ fontSize: '11px', fontWeight: '900', color: '#f97316' }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '9px', fontWeight: '900', paddingTop: '10px', textTransform: 'uppercase' }} />
                  <Line type="monotone" name="% Grasa" dataKey="grasa" stroke="#f97316" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      <div className="overflow-x-auto custom-scrollbar">
        <table className="w-full text-left border-collapse min-w-[750px]">
          <thead>
            <tr className="bg-white border-b border-slate-100">
              <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest w-[160px]">Fecha / Sede</th>
              <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Peso Total (kg)</th>
              <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">% Grasa Corporal</th>
              <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Masa Muscular (kg)</th>
              <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Cintura (cm)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {citas.map((cita, index) => {
              // Comparar contra el anterior cronológico (que en el array DESC es el elemento index + 1)
              const citaAntigua = citas[index + 1];
              const ev = cita.evolucion;
              const evPrevia = citaAntigua?.evolucion;

              const fechaObj = new Date(cita.fechaHora);
              const isToday = new Date().toDateString() === fechaObj.toDateString();
              const fecha = isToday ? "Hoy" : fechaObj.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
              
              const esVirtual = cita.sede === "VIRTUAL";

              return (
                <tr key={cita.id} className={`hover:bg-slate-50/50 transition-colors group ${index === 0 ? 'bg-blue-50/20' : ''}`}>
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-2">
                      <p className={`text-sm font-black ${index === 0 ? 'text-blue-700' : 'text-slate-700'}`}>{fecha}</p>
                      {index === 0 && <span className="px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-widest bg-blue-100 text-blue-600 border border-blue-200">Actual</span>}
                    </div>
                    <p className="text-[9px] font-black uppercase tracking-widest mt-1.5 flex items-center gap-1.5">
                      {esVirtual ? (
                        <span className="text-cyan-600 bg-cyan-50 px-2 py-0.5 rounded border border-cyan-100 flex items-center gap-1"><span className="text-xs">🌐</span> Virtual</span>
                      ) : (
                        <span className="text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100 flex items-center gap-1"><span className="text-xs">🏢</span> Presencial</span>
                      )}
                    </p>
                  </td>
                  
                  {/* Peso */}
                  <td className="px-6 py-5">
                     <div className="flex items-center gap-3">
                        <span className="text-sm font-black text-slate-700">{ev?.pesoKg ? ev.pesoKg.toFixed(1) : '-'}</span>
                        {index < citas.length - 1 && (
                          <DeltaVisual actual={ev?.pesoKg} previo={evPrevia?.pesoKg} tipoBuenResultado="baja" />
                        )}
                     </div>
                  </td>

                  {/* Grasa */}
                  <td className="px-6 py-5">
                     <div className="flex items-center gap-3">
                        <span className="text-sm font-black text-slate-700">{ev?.porcentajeGrasa ? ev.porcentajeGrasa.toFixed(1) + "%" : '-'}</span>
                        {index < citas.length - 1 && (
                          <DeltaVisual actual={ev?.porcentajeGrasa} previo={evPrevia?.porcentajeGrasa} tipoBuenResultado="baja" />
                        )}
                     </div>
                  </td>

                  {/* Musculo */}
                  <td className="px-6 py-5">
                     <div className="flex items-center gap-3">
                        <span className="text-sm font-black text-slate-700">{ev?.masaMuscularKg ? ev.masaMuscularKg.toFixed(1) : '-'}</span>
                        {index < citas.length - 1 && (
                          <DeltaVisual actual={ev?.masaMuscularKg} previo={evPrevia?.masaMuscularKg} tipoBuenResultado="sube" />
                        )}
                     </div>
                  </td>

                  {/* Cintura */}
                  <td className="px-6 py-5">
                     <div className="flex items-center gap-3">
                        <span className="text-sm font-black text-slate-700">{ev?.cinturaCm ? ev.cinturaCm.toFixed(1) : '-'}</span>
                        {index < citas.length - 1 && (
                          <DeltaVisual actual={ev?.cinturaCm} previo={evPrevia?.cinturaCm} tipoBuenResultado="baja" />
                        )}
                     </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
