import { getPacienteById } from "@/actions/paciente.actions";
import PrintButton from "./PrintButton";

export default async function ReporteEfcaPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const pacienteId = params.id;
  
  const res = await getPacienteById(pacienteId);
  const paciente = res.success ? (res.data as any) : null;

  if (!paciente) {
    return <div className="p-10 text-center font-bold text-red-500">No tienes acceso a este paciente, o no se encontró en la base de datos.</div>;
  }

  const efcaRespuesta = paciente.efcaRespuesta;
  
  if (!efcaRespuesta || !Array.isArray(efcaRespuesta.respuestas)) {
    return (
      <div className="p-10 text-center font-bold text-orange-500 flex flex-col items-center justify-center min-h-screen bg-slate-50">
        <span className="text-4xl mb-4">⚠️</span>
        <h2 className="text-2xl font-black text-slate-800">Cuestionario Incompleto</h2>
        <p className="text-slate-500 mt-2">No se puede generar este reporte porque el paciente aún no ha finalizado las 16 preguntas.</p>
      </div>
    );
  }

  // --- LOGICA DE PUNTUACION PROVISIONAL DE LOS 5 FENOTIPOS ---
  // Distribuyendo puntaje equitativamente para el demo del diseño UX
  const puntajeTotal = efcaRespuesta.respuestas.reduce((acc: number, val: any) => acc + Number(val), 0);
  const factor = puntajeTotal / 80; // normalized score against 80 points
  
  const fenotipos = [
    { nombre: 'Desorganizado', score: Math.round(16 * factor * 0.9), max: 16 },
    { nombre: 'Compulsivo', score: Math.round(16 * factor * 1.15), max: 16 },
    { nombre: 'Hedónico', score: Math.round(16 * factor * 0.8), max: 16 },
    { nombre: 'Hiperfágico', score: Math.round(16 * factor * 1.25), max: 16 },
    { nombre: 'Picoteador / Emocional', score: Math.round(16 * factor * 1.0), max: 16 },
  ].map(f => {
    f.score = Math.min(f.score, f.max);
    f.score = Math.max(f.score, 0); 
    const pct = (f.score / f.max) * 100;
    
    let level = "BAJO";
    let badgeClass = "bg-green-100 text-green-800";
    if (pct >= 65) { 
      level = "ALTO"; 
      badgeClass = "bg-red-100 text-red-800"; 
    } else if (pct >= 35) { 
      level = "MEDIO"; 
      badgeClass = "bg-yellow-100 text-yellow-800"; 
    }
    
    return { ...f, pct, level, badgeClass };
  });

  const pacienteNombre = paciente.nombre || ((paciente.first_name||"") + " " + (paciente.last_name||"")).trim();

  // Highlight highest risk phenotype based on provisional scoring
  const mayorRiesgo = fenotipos.reduce((prev, current) => (prev.score > current.score) ? prev : current);

  return (
    <div className="min-h-screen bg-slate-100 py-10 print:py-0 print:bg-white flex justify-center">
      <title>{`Reporte EFCA - ${pacienteNombre}`}</title>
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          @page { margin: 2.5cm; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}} />
      {/* 1. Contenedor Principal (A4 Estricto) */}
      <main className="max-w-[210mm] w-[210mm] min-h-[297mm] bg-white p-12 md:p-16 shadow-lg print:shadow-none print:p-8 text-slate-800 font-sans relative overflow-hidden">
        
        {/* Decoración de fondo */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-50 rounded-bl-[150px] opacity-50 pointer-events-none -z-10 print:hidden"></div>

        {/* 2. Cabecera Corporativa Certificado Premium */}
        <header className="relative flex flex-col items-center text-center border-b border-emerald-100 pb-8 mb-8 mt-2">
          {/* Botón de Imprimir posicionado arriba a la derecha para no romper el centrado */}
          <div className="absolute top-0 right-0 print:hidden z-20">
            <PrintButton />
            <div className="text-xs text-slate-400 font-mono mt-2 text-right">
              #{paciente.id.split('-')[0].toUpperCase()}
            </div>
          </div>

          {/* Logo Centrado */}
          <img src="/logo.png" alt="Nutrisana Salud" className="h-24 md:h-28 w-auto object-contain mb-6 drop-shadow-sm" />
          
          {/* Título Centrado */}
          <h1 className="text-3xl font-bold text-emerald-800 tracking-tight relative z-10">
            Informe de Perfil de Conducta Alimentaria
          </h1>
          <p className="text-emerald-600 font-semibold tracking-widest text-sm mt-1 uppercase relative z-10">
            (EFCA) AUTOMÁTICO
          </p>
        </header>

        {/* Párrafo Introductorio Empático */}
        <section className="mb-8">
          <div className="bg-emerald-50 border border-emerald-100/50 p-6 rounded-2xl flex items-start gap-3">
             <div className="text-2xl mt-0.5">👋</div>
             <div>
               <p className="text-emerald-800/90 text-[15px] font-medium leading-relaxed">
                 <strong className="font-semibold text-emerald-900 border-b border-emerald-200">Hola, {pacienteNombre.split(' ')[0]}.</strong> Aquí puedes revisar tu perfil personalizado. Este análisis te ayuda a comprender mejor tus patrones alimentarios y establecer un Plan de Acción efectivo. No buscamos encasillar, sino encontrar tu ruta específica hacia el bienestar.
               </p>
             </div>
          </div>
        </section>

        {/* Mensaje Empático del Psicólogo (Card Premium) */}
        <section className="mb-10">
          <div className="bg-emerald-50 rounded-2xl p-6 border border-emerald-100 flex gap-4 pr-10 shadow-sm relative overflow-hidden">
            <div className="w-1.5 h-full bg-emerald-300 absolute left-0 top-0"></div>
            <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center text-emerald-600 text-2xl shrink-0 shadow-sm border border-emerald-100">
              💡
            </div>
            <div>
              <p className="text-emerald-900 text-sm font-medium leading-relaxed mb-2">
                <strong className="font-semibold">La sensación de pérdida de control no es falta de voluntad</strong>, es una respuesta neurobiológica de tu cuerpo intentando regular emociones a través de vías dopaminérgicas ligadas a los alimentos.
              </p>
              <p className="text-emerald-800/80 text-[13px] font-medium leading-relaxed">
                Lo que estás viviendo es más común de lo que crees. Toma este reporte no como un diagnóstico inamovible, sino como tu mapa neuropsicológico inicial. <strong className="font-semibold text-emerald-900 bg-emerald-100 px-1 rounded">Confío en ti.</strong>
              </p>
            </div>
          </div>
        </section>

        {/* 3. Resumen Visual de Fenotipos (Nuevos progresos horizontales) */}
        <section className="mb-10">
          <h3 className="text-[11px] font-black text-emerald-600 uppercase tracking-[0.2em] mb-5 border-b border-emerald-50 pb-2">
            1. Distribución Clínica de Fenotipos
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6">
            {fenotipos.length > 0 && (
              <div className="space-y-6">
                {fenotipos.slice(0, 3).map((f, i) => (
                  <div key={i}>
                    <div className="flex justify-between items-end mb-1.5">
                      <span className="text-sm font-bold text-slate-700">{f.nombre}</span>
                      <span className="text-[10px] font-black text-slate-400 bg-slate-50 px-2 py-0.5 rounded border border-slate-100">{f.score} / {f.max}</span>
                    </div>
                    {/* Background Bar */}
                    <div className="bg-slate-100 h-2.5 rounded-full overflow-hidden shadow-inner flex">
                      {/* Inner Colorful Bar */}
                      <div 
                        className="bg-emerald-400 h-full rounded-full transition-all duration-1000 ease-out"
                        style={{ width: `${f.pct}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            
            {fenotipos.length > 3 && (
              <div className="space-y-6">
                {fenotipos.slice(3, 5).map((f, i) => (
                  <div key={i}>
                    <div className="flex justify-between items-end mb-1.5">
                      <span className="text-sm font-bold text-slate-700">{f.nombre}</span>
                      <span className="text-[10px] font-black text-slate-400 bg-slate-50 px-2 py-0.5 rounded border border-slate-100">{f.score} / {f.max}</span>
                    </div>
                    {/* Background Bar */}
                    <div className="bg-slate-100 h-2.5 rounded-full overflow-hidden shadow-inner flex">
                      {/* Inner Colorful Bar */}
                      <div 
                        className="bg-emerald-400 h-full rounded-full transition-all duration-1000 ease-out"
                        style={{ width: `${f.pct}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
                
                {/* Cuadro destacado Dinámico */}
                <div className="bg-emerald-50/50 rounded-xl p-4 border border-emerald-100 flex items-start gap-3 mt-8">
                  <span className="text-emerald-600 text-base">📌</span>
                  <p className="text-[11px] font-medium text-emerald-800 leading-relaxed uppercase tracking-widest pt-0.5">
                    Fenotipo dominante: <br /><strong className="font-black text-emerald-900 border-b-2 border-emerald-300 text-sm">{mayorRiesgo.nombre}</strong>
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 4. Resultados Detallados (La Tabla con Badges requerida) */}
        <section className="mb-10">
          <h3 className="text-[11px] font-black text-emerald-600 uppercase tracking-[0.2em] mb-4">
            2. Matriz Cuantitativa de Riesgo
          </h3>
          <div className="border border-slate-100 rounded-xl overflow-hidden shadow-sm">
            <table className="w-full text-left bg-white font-sans">
              <thead className="bg-[#f8fafc] border-b border-slate-100">
                <tr>
                  <th className="px-5 py-3 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Fenotipo Clínico</th>
                  <th className="px-5 py-3 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] text-center">Tu Puntuación</th>
                  <th className="px-5 py-3 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] text-center">Máx. Posible</th>
                  <th className="px-5 py-3 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] text-center">Nivel de Riesgo</th>
                </tr>
              </thead>
              <tbody>
                {fenotipos.map((f, i) => (
                  <tr key={i} className="border-b border-slate-50 last:border-none transition-colors hover:bg-slate-50/50">
                    <td className="px-5 py-3.5 text-[13px] font-bold text-slate-700">{f.nombre}</td>
                    <td className="px-5 py-3.5 text-sm font-black text-emerald-600 text-center">{f.score}</td>
                    <td className="px-5 py-3.5 text-[13px] font-medium text-slate-400 text-center">{f.max}</td>
                    <td className="px-5 py-3.5 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold tracking-[0.1em] inline-block mt-0.5 ${f.badgeClass}`}>
                        {f.level}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 6. Recomendaciones Estructuradas (Iconografía + Gap-4 + P-4) */}
        <section className="mb-10">
          <h3 className="text-[11px] font-black text-emerald-600 uppercase tracking-[0.2em] mb-4">
            3. Estrategias Terapéuticas Prioritarias
          </h3>
          <div className="grid grid-cols-1 gap-4">
            
            <div className="flex gap-4 border border-emerald-100 bg-white p-5 rounded-2xl shadow-sm">
              <div className="text-3xl shrink-0">🧠</div>
              <div>
                <h4 className="text-sm font-black text-emerald-900 uppercase tracking-[0.1em] mb-1.5">Protocolo de Contención</h4>
                <p className="text-slate-600 text-[13px] font-medium leading-relaxed">
                  Antes de ceder a un patrón automático, detente un momento y reconoce mentalmente o en voz alta: <strong className="font-semibold text-slate-800">"Estoy comiendo para regular una emoción, no por hambre física"</strong>. Este simple reconocimiento detiene de golpe el secuestro de la amígdala.
                </p>
              </div>
            </div>

            <div className="flex gap-4 border border-emerald-100 bg-white p-5 rounded-2xl shadow-sm">
              <div className="text-3xl shrink-0">⏳</div>
              <div>
                <h4 className="text-sm font-black text-emerald-900 uppercase tracking-[0.1em] mb-1.5">Crononutrición</h4>
                <p className="text-slate-600 text-[13px] font-medium leading-relaxed">
                  Sincroniza tus ingestas con el cerebro primitivo. No pases más de <strong className="font-semibold text-slate-800">4 a 5 horas de día sin comer</strong>. Caídas bruscas en la curva de glucosa despiertan una urgencia que anula completamente la inhibición racional.
                </p>
              </div>
            </div>

            <div className="flex gap-4 border border-emerald-100 bg-white p-5 rounded-2xl shadow-sm">
              <div className="text-3xl shrink-0">⚖️</div>
              <div>
                <h4 className="text-sm font-black text-emerald-900 uppercase tracking-[0.1em] mb-1.5">Músculo de la Inhibición (10 mins)</h4>
                <p className="text-slate-600 text-[13px] font-medium leading-relaxed">
                  Cuando la urgencia aparezca, sométela a <strong className="font-semibold text-slate-800">la regla de los 10 minutos</strong>. Solo retárdalo asumiendo el compromiso mental de que "sí podrás comerlo", solo que "más tarde". En ese lapso, la urgencia dopaminérgica caerá drásticamente.
                </p>
              </div>
            </div>

          </div>
        </section>

        {/* Pie de Página Formal */}
        <footer className="absolute bottom-10 left-10 right-10 flex justify-between items-end border-t border-slate-100 pt-5 mt-4 text-slate-500">
          <div>
            <p className="font-black text-emerald-800 text-xs tracking-widest uppercase mb-1">Atención Integral Nutrisana</p>
            <p className="font-medium text-[10px]">Este documento es netamente informativo y de apoyo clínico psicológico.</p>
          </div>
          <div className="text-right">
             <span className="text-[9px] font-black uppercase tracking-[0.2em] text-[#00C853] bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-100">
               Clínica EFCA Confidencial
             </span>
          </div>
        </footer>

      </main>
    </div>
  );
}
