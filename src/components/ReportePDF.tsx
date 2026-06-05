"use client";

import { ItemComida, Paciente, Usuario } from "../types";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend
} from "recharts";

interface ReportePDFProps {
  paciente: Paciente | null; // Puede ser null si el nutricionista armó la dieta sin seleccionar un paciente
  usuarioActivo: Usuario;
  desayuno: ItemComida[];
  almuerzo: ItemComida[];
  cena: ItemComida[];
  objetivoCalorico: number;
  onClose: () => void;
}

// Explicación: Modal que se pinta en pantalla completa.
// Contiene clases limpias "print:*" de Tailwind para asegurar que en la hoja A4 se vea perfecto.
export default function ReportePDF({ paciente, usuarioActivo, desayuno, almuerzo, cena, objetivoCalorico, onClose }: ReportePDFProps) {

  // Función para imprimir directamente
  const handlePrint = () => {
    window.print();
  };

  // === CÁLCULOS SEGUROS PARA GRÁFICOS (Fase 10.3) ===
  const um = (paciente as any)?.citas?.[0]?.evolucion || (paciente as any)?.ultimas_metricas;
  const pesoKg = um?.pesoKg || um?.peso_kg || 0;
  const grasaPct = um?.porcentajeGrasa || um?.grasa_corporal_porcentaje || 0;
  const musculoKg = um?.masaMuscularKg || um?.masa_muscular_kg || 0;
  const grasaVisceral = um?.grasaVisceral || um?.grasa_visceral || 0;

  const grasaKg = (pesoKg * grasaPct) / 100;
  const restoKg = Math.max(0, pesoKg - grasaKg - musculoKg);

  const dataComposicion = [
    {
      name: "Composición",
      "Grasa Corporal": parseFloat(grasaKg.toFixed(1)),
      "Masa Muscular": parseFloat(musculoKg.toFixed(1)),
      Resto: parseFloat(restoKg.toFixed(1)),
    }
  ];

  // Subcomponente interno para renderizar las filas de comidas limpiamente
  const RenderizarComida = ({ titulo, items }: { titulo: string, items: ItemComida[] }) => (
    <div className="mb-6">
      <h3 className="font-bold text-lg text-blue-800 border-b-2 border-blue-100 pb-2 mb-3 mt-4 print:text-black print:border-gray-200">{titulo}</h3>
      {items.length === 0 ? (
        <p className="text-gray-400 italic text-sm">Sin alimentos asignados.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((item, idx) => (
            <li key={idx} className="flex justify-between items-center bg-slate-50 p-3 rounded-lg print:bg-transparent print:p-1 print:border-b print:border-gray-100">
              <span className="font-semibold text-slate-700 print:text-black">
                {item.item.nombre}
              </span>
              <span className="text-sm font-medium text-slate-500 bg-white px-3 py-1 rounded shadow-sm border border-gray-100 print:shadow-none print:border-none print:p-0 print:text-black">
                {item.medida_seleccionada?.unidad || `${item.cantidad_gramos}g`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 print:p-0 print:bg-white print:block overflow-y-auto">

      {/* Caja blanca del reporte (Papel A4 aproximado) */}
      <div className="bg-white w-full max-w-3xl rounded-3xl shadow-2xl overflow-hidden relative print:shadow-none print:rounded-none">

        {/* Barra de herramientas superior (Oculta al imprimir) */}
        <div className="bg-slate-800 p-4 flex justify-between items-center print:hidden sticky top-0">
          <h2 className="text-white font-bold flex items-center gap-2">📄 Vista Previa de Reporte</h2>
          <div className="flex gap-3">
            <button onClick={onClose} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-xl text-sm font-bold transition">
              Cerrar
            </button>
            <button onClick={handlePrint} className="px-6 py-2 bg-blue-500 hover:bg-blue-400 text-white rounded-xl text-sm font-black transition flex items-center gap-2 shadow-lg">
              🖨️ Imprimir / Guardar PDF
            </button>
          </div>
        </div>

        {/* CONTENIDO DEL REPORTE (Lo que sale en papel) */}
        <div className="p-8 md:p-12 print:p-0">

          {/* Cabecera del Documento */}
          <div className="flex justify-between items-start mb-10 border-b-4 border-blue-600 pb-6 print:border-black">
            <div>
              <img src="https://i.imgur.com/uAjsi6E.png" alt="Nutrisana Logo" className="h-16 object-contain mb-2" />
              <h1 className="text-2xl font-black text-slate-800 tracking-tight print:text-black">Nutrisana Salud</h1>
              <p className="text-sm text-slate-500 uppercase font-bold tracking-widest print:text-gray-600">Plan Nutricional Personalizado</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-bold text-slate-800 print:text-black">Fecha: {new Date().toLocaleDateString()}</p>
              <p className="text-sm text-slate-600 mt-1 print:text-gray-600">Atendido por: <br /><span className="font-bold text-blue-700 print:text-black">{usuarioActivo.nombre}</span></p>
            </div>
          </div>

          {/* Información del Paciente (Si existe) */}
          {paciente ? (
            <div className="bg-slate-50 rounded-2xl p-6 mb-8 border border-slate-100 print:bg-white print:border-gray-300">
              <h2 className="text-xl font-black text-slate-800 mb-4 print:text-black">👨‍⚕️ Paciente: {paciente.nombre}</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-wider print:text-gray-500">Edad</p>
                  <p className="font-bold text-slate-700 text-lg print:text-black">{paciente.edad} años</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-wider print:text-gray-500">Peso Base</p>
                  <p className="font-bold text-slate-700 text-lg print:text-black">{pesoKg} kg</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-wider print:text-gray-500">Grasa Corp.</p>
                  <p className="font-bold text-slate-700 text-lg print:text-black">{grasaPct}%</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-wider print:text-gray-500">Meta Calórica</p>
                  <p className="font-bold text-blue-600 text-lg print:text-black">{objetivoCalorico} kcal</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-orange-50 rounded-2xl p-6 mb-8 border border-orange-100 print:bg-white print:border-gray-300">
              <p className="text-orange-800 font-medium">Este plan nutricional general ha sido elaborado sin un paciente específico en contexto con una meta base de {objetivoCalorico} kcal.</p>
            </div>
          )}

          {/* RADIOGRAFÍA DE COMPOSICIÓN (Fase 10.3 - Solo si hay paciente) */}
          {paciente && (
            <div className="mb-10 space-y-4">
              <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-3 border-b border-slate-100 pb-2 flex items-center gap-2">
                <span>📊</span> Radiografía de Composición
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Gráfico 1: Barras Apiladas (Composición del Peso) */}
                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col h-64">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4">Distribución del Peso Total ({pesoKg} kg)</label>
                  <div className="flex-1 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        layout="vertical"
                        data={dataComposicion}
                        margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                      >
                        <XAxis type="number" hide />
                        <YAxis type="category" dataKey="name" hide />
                        <Tooltip
                          cursor={{ fill: 'transparent' }}
                          contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                        />
                        <Legend verticalAlign="bottom" iconType="circle" />
                        <Bar dataKey="Grasa Corporal" stackId="a" fill="#ef4444" radius={[4, 0, 0, 4]} barSize={40} />
                        <Bar dataKey="Masa Muscular" stackId="a" fill="#0ea5e9" barSize={40} />
                        <Bar dataKey="Resto" stackId="a" fill="#e5e7eb" radius={[0, 4, 4, 0]} barSize={40} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Gráfico 2: Medidor Semáforo (Grasa Visceral) */}
                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col h-64">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4">Riesgo Metabólico (Grasa Visceral)</label>
                  <div className="flex-1 flex flex-col items-center justify-center">
                    <p className="text-4xl font-black text-slate-800 mb-2">{grasaVisceral}</p>

                    {/* Barra de progreso (Semáforo) */}
                    <div className="w-full max-w-[200px] h-3 bg-gradient-to-r from-green-500 via-yellow-400 to-red-500 rounded-full relative mb-4 mt-2">
                      <div
                        className="absolute top-[-8px] w-4 h-4 bg-white border-2 border-slate-800 rounded-full shadow-md transition-all duration-1000"
                        style={{
                          left: `${Math.min(100, (Number(grasaVisceral) / 20) * 100)}%`,
                          transform: 'translateX(-50%)'
                        }}
                      ></div>
                    </div>

                    <div className="flex justify-between w-full max-w-[200px] text-[10px] font-bold text-slate-400 px-1">
                      <span>BAJO</span>
                      <span>ALTO</span>
                    </div>

                    {(() => {
                      const val = Number(grasaVisceral);
                      if (val < 10) return <p className="mt-4 text-xs font-bold text-green-600 bg-green-50 px-3 py-1 rounded-full border border-green-100">Riesgo Bajo (Óptimo)</p>;
                      if (val < 15) return <p className="mt-4 text-xs font-bold text-yellow-600 bg-yellow-50 px-3 py-1 rounded-full border border-yellow-100">Riesgo Moderado</p>;
                      return <p className="mt-4 text-xs font-bold text-red-600 bg-red-50 px-3 py-1 rounded-full border border-red-100">Riesgo Alto (Alerta)</p>;
                    })()}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* MENÚ DEL DÍA (Solo Lectura) */}
          <div className="mb-8 border-t border-slate-100 pt-6">
            <h2 className="text-2xl font-black text-slate-800 mb-6 print:text-black">🍽️ Menú Asignado</h2>

            <RenderizarComida titulo="Desayuno" items={desayuno} />
            <RenderizarComida titulo="Almuerzo" items={almuerzo} />
            <RenderizarComida titulo="Cena" items={cena} />

          </div>

          {/* MÓDULO DE CIERRE CLÍNICO (Fase 10.3) */}
          {paciente && (
            <div className="mt-10 p-6 bg-slate-50 border border-slate-200 rounded-2xl print:bg-white print:border-gray-200">
              <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                <span>📝</span> Diagnóstico y Metas de Recomposición
              </h4>
              <p className="text-sm font-medium text-slate-700 leading-relaxed italic border-l-4 border-blue-500 pl-4 py-1 print:text-black print:border-black">
                "Objetivo inicial: Reducción del 5% del peso corporal enfocado en tejido adiposo, preservando la masa muscular."
              </p>
              <div className="mt-4 text-[10px] text-slate-400 font-medium">Nota: Plan de alimentación ajustado a requerimientos basales calculados por análisis de bioimpedancia clínica.</div>
            </div>
          )}

          <div className="mt-12 pt-8 border-t border-slate-200 text-center print:border-gray-300">
            <p className="text-xs text-slate-400 font-medium italic print:text-gray-500">
              Las recomendaciones descritas en este documento son de carácter informativo y deben seguirse bajo supervisión directa.
              <br /> Nutrisana Salud © {new Date().getFullYear()}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
