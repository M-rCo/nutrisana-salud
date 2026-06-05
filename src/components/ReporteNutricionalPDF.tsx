"use client";

import React, { useRef } from 'react';
import { Download, X, Calendar, Utensils } from 'lucide-react';
import { useReactToPrint } from 'react-to-print';
import { MealOutput } from '../lib/dietEngine';
import { LOGO_BASE64 } from '../utils/logoBase64';

const sanitizePdfText = (val: any, maxLen = 1000): string => {
  if (val === null || val === undefined) return '';
  return String(val).replace(/[\x00-\x1F\x7F]/g, '').slice(0, maxLen).trim();
};

const getSafeValue = (val: any) => (val !== undefined && val !== null && String(val).trim() !== '') ? val : '-';

const renderSafeText = (data: any, tipoFallback: 'cocina' | 'despedida') => {
  const defaultCocina = <p className="text-sm text-slate-600 mt-2 font-medium">Prioriza cocciones a la plancha, al vapor o al horno. Usa especias naturales, orégano y evita el exceso de aceites. Llena la mitad de tu plato con vegetales frescos.</p>;
  const defaultDespedida = <p className="text-sm text-slate-600 mt-2 font-medium">Estoy muy orgullosa de que hayas tomado la decisión de invertir en tu salud. Recuerda que este es un proceso de constancia y cada elección saludable suma. ¡Confío plenamente en tu capacidad para lograr tus objetivos, vamos con todo!</p>;

  if (!data) return tipoFallback === 'cocina' ? defaultCocina : defaultDespedida;

  let textStr = typeof data === 'string' ? data : JSON.stringify(data);

  if (textStr.includes('titulo:') || textStr.includes('Comida 1') || textStr.includes('macros')) {
    return tipoFallback === 'cocina' ? defaultCocina : defaultDespedida;
  }

  if (Array.isArray(data)) {
    return data.map((item, idx) => (
      <p key={idx} className="flex items-start gap-2 text-sm text-slate-600 text-justify mt-2 whitespace-pre-wrap break-words">
        <span className="text-emerald-500 font-bold">•</span> {sanitizePdfText(String(item), 800)}
      </p>
    ));
  }

  let text = textStr.replace(/[{}"[\]]/g, ' ').trim();
  return text.split('\n').filter(Boolean).map((p: string, i: number) => (
    <p key={i} className="text-sm text-slate-600 text-justify mt-2 whitespace-pre-wrap break-words">{p.trim()}</p>
  ));
};

interface ReporteNutricionalPDFProps {
  paciente: any;
  peso?: number | string;
  talla?: number | string;
  usuarioActivo: any;
  dietaSemanal: Record<string, MealOutput[] | null> | any;
  objetivoCalorico: number;
  onClose: () => void;
}

export default function ReporteNutricionalPDF({
  paciente, peso, talla, dietaSemanal, objetivoCalorico, onClose
}: ReporteNutricionalPDFProps) {
  const reportRef = useRef<HTMLDivElement>(null);

  const handleDownloadPDF = useReactToPrint({
    contentRef: reportRef,
    documentTitle: `Plan_Nutricional_${paciente?.nombre?.replace(/\s+/g, '_') || 'Paciente'}`,
    onPrintError: (error) => console.warn('Print dialog ignoró un error menor:', error),
    pageStyle: `
      @page { 
        size: legal portrait; 
        margin: 0 !important; 
      } 
      @media print { 
        html, body {
          width: 100% !important;
          margin: 0 !important;
          padding: 0 !important;
          background-color: white !important;
          -webkit-print-color-adjust: exact !important; 
          print-color-adjust: exact !important; 
        }
        #reporte-nutricional {
          width: 100% !important;
          max-width: none !important; 
          margin: 0 !important;
          padding: 0 !important;
          box-shadow: none !important;
        }
        .print-page {
          width: 100% !important;
          padding: 20mm !important; 
          box-sizing: border-box !important;
          page-break-after: always !important;
          page-break-inside: avoid !important;
        }
        .print-page:last-child {
          page-break-after: auto !important;
        }
        .no-print { display: none !important; } 
      }
    `
  });

  const triggerPrint = () => {
    try {
      handleDownloadPDF();
    } catch (e) {
      console.warn("Print action fue interrumpida", e);
    }
  };

  const diasOrdenados = ['Día 1', 'Día 2', 'Día 3', 'Día 4', 'Día 5', 'Día 6', 'Día 7'];

  const enfoqueDeportivo = dietaSemanal?.enfoque_deportivo || `Hola ${paciente?.nombre ? paciente.nombre.split(' ')[0] : 'paciente'}, soy tu fisioterapeuta clínica. Sé que dar el primer paso y encontrar la voluntad para ejercitarse no siempre es fácil, pero estoy aquí para guiarte. El movimiento será nuestro mejor aliado, no solo para quemar calorías, sino para fortalecer tus articulaciones y darte más energía. Iremos a tu propio ritmo, sin presiones pero con constancia. ¡Tú puedes lograrlo!`;

  const ejPermitidos = (Array.isArray(dietaSemanal?.ejercicios_permitidos) && dietaSemanal.ejercicios_permitidos.length > 0) ? dietaSemanal.ejercicios_permitidos : [
    "🚶 Caminata rápida o trote ligero: 30 a 45 minutos continuos a intensidad moderada para calentar y activar el metabolismo.",
    "🦵 Sentadillas (Peso corporal): Mantén la espalda recta y baja hasta los 90 grados. Realiza 3 series de 12 a 15 repeticiones. Descanso: 45 seg.",
    "💪 Planchas / Flexiones (Apoyando rodillas si es necesario): Brazos a la altura de los hombros. Realiza 3 series de 10 a 12 repeticiones. Descanso: 60 seg.",
    "🍑 Puente de Glúteo: Recostado boca arriba, eleva la cadera contrayendo los glúteos. Realiza 3 series de 15 repeticiones. Descanso: 45 seg."
  ];

  const ejProhibidos = (Array.isArray(dietaSemanal?.ejercicios_prohibidos) && dietaSemanal.ejercicios_prohibidos.length > 0) ? dietaSemanal.ejercicios_prohibidos : [
    "Levantamiento de pesos máximos sin supervisión profesional o técnica depurada.",
    "Ejercicios pliométricos (saltos de caja, burpees intensos) si hay sobrepeso, para proteger las articulaciones de las rodillas.",
    "Entrenar el mismo grupo muscular todos los días sin permitir 48 horas de recuperación."
  ];

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/70 backdrop-blur-md p-4 overflow-y-auto">
      <div className="fixed top-6 right-6 flex gap-3 z-[70] no-print">
        <button onClick={triggerPrint} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-2xl font-bold shadow-2xl transition-all hover:scale-105 active:scale-95">
          <Download size={20} /> Descargar PDF Premium
        </button>
        <button onClick={onClose} className="p-3 bg-white/10 hover:bg-white/20 text-white rounded-2xl backdrop-blur-sm transition-all shadow-xl">
          <X size={24} />
        </button>
      </div>

      <div ref={reportRef} id="reporte-nutricional" className="bg-transparent text-slate-900 w-full max-w-[800px] print:max-w-none p-0 font-sans print:w-full space-y-6 print:space-y-0 mx-auto">

        {/* --- PÁGINA 1: PORTADA --- */}
        <div className="bg-white rounded-3xl p-8 print:p-0 print:rounded-none shadow-xl print:shadow-none print-page flex flex-col justify-between">
          {(() => {
            const evalReciente = paciente?.citas?.[0]?.evolucion || paciente?.datos_clinicos?.evolucion || paciente?.evolucion || paciente || {};
            const evalAnterior = paciente?.citas?.[1]?.evolucion || paciente?.evolucion_anterior || {};

            const pesoFinal = evalReciente?.pesoKg || paciente?.peso || peso || 0;
            const tallaFinal = paciente?.talla || paciente?.estatura_cm || talla || 0;
            const objetivoReal = paciente?.anamnesis?.objetivo || paciente?.objetivo || "Plan Personalizado";

            const grasaFinal = evalReciente?.porcentajeGrasa || paciente?.porcentajeGrasa || paciente?.datos_clinicos?.porcentajeGrasa || evalAnterior?.porcentajeGrasa;
            const musculoFinal = evalReciente?.masaMuscularKg || paciente?.masaMuscularKg || paciente?.datos_clinicos?.masaMuscularKg || evalAnterior?.masaMuscularKg;
            const visceralFinal = evalReciente?.grasaVisceral || paciente?.grasaVisceral || paciente?.datos_clinicos?.grasaVisceral || evalAnterior?.grasaVisceral;
            const aguaFinal = evalReciente?.porcentajeAgua || paciente?.porcentajeAgua || paciente?.datos_clinicos?.porcentajeAgua || evalAnterior?.porcentajeAgua;

            const tallaCm = Number(tallaFinal);
            const tallaMetros = tallaCm > 10 ? tallaCm / 100 : tallaCm;
            const imcCalculado = (pesoFinal > 0 && tallaMetros > 0) ? (pesoFinal / (tallaMetros * tallaMetros)).toFixed(1) : '--';

            let diagnosticoOMS = paciente?.diagnostico || objetivoReal || 'EVALUACIÓN PREVENTIVA';
            if (imcCalculado !== '--') {
              const val = Number(imcCalculado);
              if (val < 18.5) diagnosticoOMS = "Bajo Peso";
              else if (val < 25) diagnosticoOMS = "Normopeso";
              else if (val < 30) diagnosticoOMS = "Sobrepeso";
              else if (val < 35) diagnosticoOMS = "Obesidad Grado I";
              else if (val < 40) diagnosticoOMS = "Obesidad Grado II";
              else diagnosticoOMS = "Obesidad Grado III";
            }
            diagnosticoOMS = diagnosticoOMS.replace(/GRADO\s*0+I/gi, 'GRADO I').replace(/GRADO\s*0+II/gi, 'GRADO II');

            const getVariacion = (act: any, ant: any, downIsGood: boolean) => {
              if (!act || !ant || String(act).trim() === '' || String(ant).trim() === '') return <span className="text-slate-300">--</span>;
              const diff = Number(act) - Number(ant);
              if (diff === 0) return <span className="text-slate-500 font-medium">=</span>;
              const formatted = diff > 0 ? `+${diff.toFixed(1)}` : diff.toFixed(1);
              const isGood = downIsGood ? diff < 0 : diff > 0;
              return <span className={`font-bold ${isGood ? 'text-emerald-600' : 'text-slate-500'}`}>{formatted}</span>;
            };

            return (
              <div className="flex-1">
                <div className="flex flex-col items-center mb-10">
                  <img src={LOGO_BASE64} alt="Nutrisana" className="h-24 w-auto object-contain mb-4" />
                  <h1 className="text-sm font-bold tracking-[0.3em] text-slate-400 uppercase">PLAN NUTRICIONAL INTEGRAL</h1>
                </div>

                <div className="mb-10">
                  <h2 className="text-3xl font-black text-slate-800 tracking-tight uppercase mb-2">
                    {sanitizePdfText(paciente?.nombre) || 'Paciente'}
                  </h2>
                  <p className="text-slate-500 font-medium tracking-widest uppercase text-sm mt-3 flex flex-wrap gap-2 items-center">
                    <span>{paciente?.edad ? `${paciente.edad} AÑOS` : 'EDAD NO REG.'}</span> <span className="text-gray-300">•</span>
                    <span>TALLA: {tallaMetros > 0 ? `${tallaMetros.toFixed(2)} M` : 'FALTA TALLA'}</span> <span className="text-gray-300">•</span>
                    <span>IMC: {imcCalculado}</span> <span className="text-gray-300">•</span>
                    <span className="px-2 py-0.5 bg-slate-100 rounded-md text-slate-800 font-bold">{diagnosticoOMS}</span>
                  </p>

                  <div className="flex flex-wrap justify-center gap-4 mt-8">
                    {[
                      { label: 'Peso Actual', value: getSafeValue(pesoFinal), unit: 'kg' },
                      { label: '% Grasa', value: getSafeValue(grasaFinal), unit: '%' },
                      { label: 'Masa Muscular', value: getSafeValue(musculoFinal), unit: 'kg' },
                      { label: 'Grasa Visceral', value: getSafeValue(visceralFinal), unit: '' },
                      { label: '% Agua Corporal', value: getSafeValue(aguaFinal), unit: '%' }
                    ].map((item, idx) => (
                      <div key={idx} className="bg-white border border-gray-100 p-4 rounded-xl flex flex-col justify-center items-center text-center flex-1 shadow-sm">
                        <span className="text-xl font-black text-slate-800">{item.value} <span className="text-xs font-bold text-slate-400">{item.unit}</span></span>
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">{item.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mb-10 w-full">
                  <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <span className="text-emerald-600">📈</span> Evolución Antropométrica
                  </h3>
                  <div className="overflow-hidden rounded-xl border border-slate-200">
                    <table className="w-full text-left bg-white">
                      <thead className="bg-emerald-600 text-white text-[10px] uppercase font-bold">
                        <tr>
                          <th className="px-3 py-2">Indicador</th>
                          <th className="px-3 py-2 text-center">Cita Ant.</th>
                          <th className="px-3 py-2 text-center">Actual</th>
                          <th className="px-3 py-2 text-center">Variación</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {[
                          { ind: 'Peso (kg)', act: pesoFinal, ant: evalAnterior?.pesoKg, downIsGood: true },
                          { ind: '% Grasa Corp.', act: grasaFinal, ant: evalAnterior?.porcentajeGrasa, downIsGood: true },
                          { ind: 'Masa Muscular (kg)', act: musculoFinal, ant: evalAnterior?.masaMuscularKg, downIsGood: false },
                          { ind: 'Grasa Visceral', act: visceralFinal, ant: evalAnterior?.grasaVisceral, downIsGood: true },
                          { ind: 'Agua Corp. (%)', act: aguaFinal, ant: evalAnterior?.porcentajeAgua, downIsGood: false }
                        ].map((f, i) => (
                          <tr key={i} className="hover:bg-slate-50">
                            <td className="px-3 py-2 font-bold text-slate-700">{f.ind}</td>
                            <td className="px-3 py-2 text-center text-slate-500">{getSafeValue(f.ant)}</td>
                            <td className="px-3 py-2 text-center font-black text-slate-800">{getSafeValue(f.act)}</td>
                            <td className="px-3 py-2 text-center">{getVariacion(f.act, f.ant, f.downIsGood)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="bg-white border border-gray-100 shadow-sm p-6 rounded-2xl">
                  <h2 className="text-lg font-black text-[#00C853] mb-4">Recomendaciones Clínicas</h2>
                  <ul className="list-disc pl-5 space-y-2 text-sm text-slate-700 font-medium marker:text-[#00C853]">
                    <li><strong>Consumo de Agua:</strong> Beber 2 vasos al despertar, 10 vasos entre comidas, y 2 vasos antes de dormir. Temperatura ambiente o tibia.</li>
                    <li><strong>Hábitos:</strong> Evitar saltarse las comidas y cumplir los horarios establecidos para regular el metabolismo.</li>
                    <li><strong>Higiene del Sueño:</strong> Dormir de 7 a 8 horas diarias de forma ininterrumpida para regular los niveles de cortisol.</li>
                  </ul>
                </div>
              </div>
            );
          })()}
        </div>

        {/* --- DÍAS DE DIETA --- */}
        {diasOrdenados.map((dia) => {
          const comidasDelDia = dietaSemanal[dia];
          if (!comidasDelDia || !Array.isArray(comidasDelDia)) return null;

          return (
            <div key={dia} className="bg-white rounded-3xl p-8 print:p-0 print:rounded-none shadow-xl print:shadow-none print-page">
              <div className="bg-white border border-slate-100 rounded-[2rem] overflow-hidden print:border-slate-300 print:border">

                <div className="bg-white border-b border-slate-100 p-6 flex justify-between items-center print:py-4 print:px-6">
                  <h2 className="text-xl font-black uppercase text-slate-800">{dia}</h2>
                  <div className="text-right">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Plan Diario</span>
                    <p className="text-sm font-black text-[#00C853]">{objetivoCalorico} kcal</p>
                  </div>
                </div>

                <div className="p-8 space-y-8 print:p-6 print:space-y-3">
                  {comidasDelDia.map((comida: any, idx: number) => {
                    const instruccion = comida.preparacion || (comida as any).instrucciones;
                    const isMainMeal = /desayuno|almuerzo|cena/i.test(comida.titulo);

                    return (
                      <div key={idx} className="relative pl-4 print:pl-0">

                        <div className="bg-slate-50 py-2 px-4 rounded-lg flex items-center gap-3 mb-4 print:mb-1 print:py-1.5 print:px-4 print:bg-[#F8FAFC]">
                          <h3 className="text-sm font-bold text-slate-800 uppercase">{comida.titulo}</h3>
                          <span className="text-xs font-medium text-slate-500">- {comida.hora}</span>
                        </div>

                        <ul className="space-y-2 px-4 print:space-y-1 print:px-4">
                          {comida.alimentos?.map((alimento: any, alIdx: number) => (
                            <li key={alIdx} className="flex items-start gap-2 text-sm">
                              <div className="w-1.5 h-1.5 bg-[#00C853] rounded-full mt-1.5 shrink-0" />
                              <div className="flex justify-between w-full">
                                <span className="font-medium text-slate-700">{alimento.nombre}</span>
                                <span className="font-bold text-slate-900">{alimento.cantidad} {alimento.unidad}</span>
                              </div>
                            </li>
                          ))}
                        </ul>

                        {isMainMeal && instruccion && String(instruccion).trim() !== '' && (
                          <div className="mt-4 bg-emerald-50/70 border border-emerald-100 rounded-xl p-4 print:mt-2 print:p-2.5">
                            <p className="text-sm text-slate-700 leading-relaxed font-medium print:leading-[1.35]">
                              <span className="font-bold text-emerald-700">👩‍🍳 Preparación: </span>
                              {sanitizePdfText(instruccion, 800)}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

              </div>
            </div>
          );
        })}

        {/* --- RECOMENDACIONES NUTRICIONALES FINALES --- */}
        <div className="bg-white rounded-3xl p-8 print:p-0 print:rounded-none shadow-xl print:shadow-none print-page flex flex-col justify-center">
          <div className="bg-white rounded-[2rem] p-8 border border-slate-100 print:border-slate-200">

            <h3 className="text-lg font-black text-[#00C853] mb-4">🏢 RECOMENDACIONES FIN DE SEMANA</h3>
            <ul className="space-y-3 text-sm text-slate-700 font-medium mb-8">
              <li><strong className="text-slate-900">Opción 1:</strong> 1 presa pollo plancha/horno + 3 rodajas papa + ensalada.</li>
              <li><strong className="text-slate-900">Opción 2:</strong> 1/4 pollo a la brasa sin piel (pecho) + ensalada fresca + 3 rodajas papa.</li>
              <li><strong className="text-slate-900">Sed Social:</strong> El alcohol son calorías vacías. Prefiere vino tinto o destilado con agua con gas + 2 vasos agua pura.</li>
            </ul>

            <h3 className="text-lg font-black text-slate-800 mb-4">⚖️ EQUIVALENCIAS RÁPIDAS</h3>
            <ul className="list-disc pl-5 space-y-3 text-sm text-slate-700 font-medium mb-8">
              <li><strong>Carbohidratos:</strong> 1 porción Arroz = 1 Papa = 1 Yuca = 1 porción Quinua.</li>
              <li><strong>Proteínas:</strong> 100g Pollo = 100g Pescado = 100g Pavita = 2 Huevos.</li>
              <li><strong>Grasas:</strong> 1/4 Palta = 1 cda Aceite Oliva = 5 Aceitunas = 1 puñado Frutos Secos.</li>
            </ul>

            <h3 className="text-lg font-black text-slate-800 mb-4">🧑‍🍳 RECOMENDACIONES DE COCINA</h3>
            <div className="text-sm text-slate-700 font-medium space-y-3 mb-8">
              {renderSafeText(dietaSemanal?.recomendaciones_cocina, 'cocina')}
            </div>

            <h3 className="text-lg font-black text-slate-800 mb-4">📝 NOTAS IMPORTANTES</h3>
            <ul className="space-y-2 text-sm text-slate-600 italic">
              <li>• Las legumbres pueden producir gases, cambie el agua de cocción tras 10 min de hervor.</li>
              <li>• Utilice sal y condimentos naturales con moderación.</li>
            </ul>

          </div>
        </div>

        {/* --- BIOMECÁNICA Y EJERCICIO --- */}
        <div className="bg-white rounded-3xl p-8 print:p-0 print:rounded-none shadow-xl print:shadow-none print-page flex flex-col justify-center">
          {/* 🌟 COMPRESIÓN 1: Reducción del padding principal del contenedor (print:p-5) */}
          <div className="bg-white border border-slate-100 shadow-sm p-8 rounded-[2rem] print:border-slate-200 print:p-5">

            {/* 🌟 COMPRESIÓN 2: Menos margen inferior en títulos */}
            <h3 className="text-xl font-black text-slate-800 text-center mb-6 print:mb-4">BIOMECÁNICA Y EJERCICIO CLÍNICO</h3>
            <p className="text-sm text-slate-600 text-center mb-8 print:mb-4 print:leading-[1.35]">
              <strong>Enfoque Deportivo:</strong> {sanitizePdfText(enfoqueDeportivo, 1000)}
            </p>

            {/* 🌟 COMPRESIÓN 3: Gap entre cajas reducido (print:gap-3) */}
            <div className="flex flex-col gap-6 print:gap-3">

              {/* 🌟 COMPRESIÓN 4: Menos padding dentro de las cajas (print:p-4) */}
              <div className="bg-emerald-50 p-6 rounded-2xl border border-emerald-100 print:p-4">
                <h4 className="text-base font-bold text-emerald-800 mb-4 print:mb-2 flex items-center justify-center gap-2">
                  <span>✅</span> Permitidos
                </h4>
                {/* 🌟 COMPRESIÓN 5: Reducción drástica del gap de las listas e interlineado apretado (print:space-y-1 print:leading-[1.3]) */}
                <ul className="space-y-5 text-sm text-slate-700 font-medium print:space-y-1">
                  {ejPermitidos.map((ej: string, i: number) => <li key={i} className="print:leading-[1.3]">• {ej}</li>)}
                </ul>
              </div>

              <div className="bg-red-50 p-6 rounded-2xl border border-red-100 print:p-4">
                <h4 className="text-base font-bold text-red-800 mb-4 print:mb-2 flex items-center justify-center gap-2">
                  <span>❌</span> Prohibidos
                </h4>
                <ul className="space-y-5 text-sm text-slate-700 font-medium print:space-y-1">
                  {ejProhibidos.map((ej: string, i: number) => <li key={i} className="print:leading-[1.3]">• {ej}</li>)}
                </ul>
              </div>

            </div>

          </div>
        </div>

        {/* --- CARTA FINAL Y FIRMA --- */}
        <div className="bg-white rounded-3xl p-8 print:p-0 print:rounded-none shadow-xl print:shadow-none print-page flex flex-col items-center justify-center">
          <div className="bg-white rounded-[2rem] p-12 w-full text-center">

            <h3 className="text-2xl font-black text-[#00C853] mb-8 uppercase tracking-widest">
              Un mensaje de tu nutricionista
            </h3>

            <div className="text-lg text-slate-700 leading-relaxed font-medium italic mb-16 max-w-2xl mx-auto">
              "{renderSafeText(dietaSemanal?.despedida_motivacional, 'despedida')}"
            </div>

            <div className="mt-12 flex flex-col items-center text-center">
              <img src="/firmas/margarita.png" alt="Firma Nutricionista" className="h-28 w-auto max-w-[220px] object-contain mb-4" />
              <div className="w-80 border-t-2 border-slate-200 mb-4"></div>
              <p className="font-black text-slate-800 text-lg uppercase tracking-wider">Lic. Margarita Quispe</p>
              <p className="text-sm font-bold text-emerald-600 uppercase tracking-widest">Nutricionista Clínica</p>
            </div>

            <div className="mt-20 flex flex-col items-center gap-6 text-center">
              <p className="text-4xl font-black text-emerald-600 italic">¡Muchos éxitos, {paciente?.nombre ? sanitizePdfText(paciente.nombre.split(' ')[0], 50) : 'en tu proceso'}!</p>
              <img src={LOGO_BASE64} alt="Nutrisana" className="h-12 w-auto opacity-90 mt-4" />
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
