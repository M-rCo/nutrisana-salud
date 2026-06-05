"use client";

import { useState, useRef, useEffect } from "react";
import { Cita, Usuario } from "../types";
import ModalCita from "./ModalCita";
import { agendarCita, reprogramarCita } from "../actions/citas.actions";
import { Normalizer } from "@/utils/textNormalizer";

import FullCalendar from "@fullcalendar/react";
import { EventDropArg } from "@fullcalendar/core";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin, { DateClickArg } from "@fullcalendar/interaction";

interface CalendarioProps {
   citas: Cita[];
   usuarioActivo: Usuario;
   onCitasActualizadas?: () => void;
}

const COLOR_SEDE_HEX: Record<string, string> = {
   "San Borja": "#8b5cf6",
   "San Miguel": "#3b82f6",
   "Los Olivos": "#f59e0b",
   "Virtual": "#94a3b8",
};

const FERIADOS_PERU = [
   { date: "2026-01-01", title: "Año Nuevo" },
   { date: "2026-04-02", title: "Jueves Santo" },
   { date: "2026-04-03", title: "Viernes Santo" },
   { date: "2026-05-01", title: "Día del Trabajo" },
   { date: "2026-06-07", title: "Día de la Bandera" },
   { date: "2026-06-29", title: "San Pedro y San Pablo" },
   { date: "2026-07-23", title: "Día de la Fuerza Aérea" },
   { date: "2026-07-28", title: "Fiestas Patrias" },
   { date: "2026-07-29", title: "Fiestas Patrias" },
   { date: "2026-08-06", title: "Batalla de Junín" },
   { date: "2026-08-30", title: "Santa Rosa de Lima" },
   { date: "2026-10-08", title: "Combate de Angamos" },
   { date: "2026-11-01", title: "Todos los Santos" },
   { date: "2026-12-08", title: "Inmaculada Concepción" },
   { date: "2026-12-09", title: "Batalla de Ayacucho" },
   { date: "2026-12-25", title: "Navidad" },
];

export default function Calendario({ citas: citasIniciales, usuarioActivo, onCitasActualizadas }: CalendarioProps) {
   const [citas, setCitas] = useState<Cita[]>(citasIniciales);
   const [modalAbierto, setModalAbierto] = useState(false);
   const [citaAEditar, setCitaAEditar] = useState<Cita | undefined>(undefined);
   const [fechaInicial, setFechaInicial] = useState<string | undefined>(undefined);

   const mainCalendarRef = useRef<FullCalendar>(null);

   useEffect(() => {
      setCitas(citasIniciales);
   }, [citasIniciales]);

   const citasVisibles = usuarioActivo.rol === "ADMIN"
      ? citas
      : citas.filter(c => c.nutricionista_asignado === usuarioActivo.nombre);

   const [errorMsg, setErrorMsg] = useState("");

   const abrirNuevaCita = (fechaStr?: string) => {
      setErrorMsg("");
      setCitaAEditar(undefined);
      setFechaInicial(fechaStr);
      setModalAbierto(true);
   };

   const abrirEdicion = (cita: Cita) => {
      setCitaAEditar(cita);
      setFechaInicial(undefined);
      setModalAbierto(true);
   };

   const guardarCita = async (citaGuardada: Cita) => {
      const startStr = `${citaGuardada.fecha}T${citaGuardada.hora}:00`;
      const fechaHora = new Date(startStr);

      if (citaGuardada.paciente_id && citaGuardada.paciente_id.length > 5) {
         const existeEnBd = citasIniciales.find(c => c.id === citaGuardada.id);

         if (existeEnBd) {
            await reprogramarCita(citaGuardada.id, fechaHora);
         } else {
            await agendarCita(citaGuardada.paciente_id, usuarioActivo.id, fechaHora);
         }

         if (onCitasActualizadas) onCitasActualizadas();
      } else {
         setErrorMsg("Error: Debes buscar y seleccionar un paciente del sistema para agendar citas.");
      }
      setModalAbierto(false);
   };

   const handleMainDateClick = (arg: DateClickArg) => {
      let clickedDate = arg.dateStr;
      if (clickedDate.includes("T")) {
         clickedDate = clickedDate.split("T")[0];
      }
      abrirNuevaCita(clickedDate);
   };

   const handleEventClick = (arg: any) => {
      if (arg.event.id.startsWith("feriado-")) return;

      const citaId = arg.event.id;
      const cita = citas.find(c => c.id === citaId);
      if (cita) abrirEdicion(cita);
   };

   const handleEventDrop = async (arg: EventDropArg) => {
      if (arg.event.id.startsWith("feriado-")) {
         arg.revert();
         return;
      }

      const citaId = arg.event.id;
      const cita = citas.find(c => c.id === citaId);
      if (!cita) {
         arg.revert();
         return;
      }

      const newDateStr = arg.event.startStr.split("T")[0];
      let newTimeStr = cita.hora;
      if (arg.event.startStr.includes("T")) {
         newTimeStr = arg.event.startStr.split("T")[1].substring(0, 5);
      }

      const modifiedCita = { ...cita, fecha: newDateStr, hora: newTimeStr };
      const startStr = `${newDateStr}T${newTimeStr}:00`;
      const fechaHora = new Date(startStr);

      setCitas(prev => prev.map(c => c.id === citaId ? modifiedCita : c));

      await reprogramarCita(citaId, fechaHora);
      if (onCitasActualizadas) onCitasActualizadas();
   };

   const eventosMapeados = citasVisibles.map(cita => {
      const citaSegura = cita as any;
      const strFecha = citaSegura.startDateIso || citaSegura.fechaHora || `${cita.fecha}T${cita.hora}:00`;
      const fechaConstruida = new Date(strFecha);
      const fechaFinConstruida = new Date(fechaConstruida.getTime() + 60 * 60 * 1000);

      const sedeDB = (citaSegura.sede || "Virtual").toLowerCase().trim();
      let colorHex = "#94a3b8";

      if (sedeDB.includes("borja")) colorHex = "#8b5cf6";
      else if (sedeDB.includes("miguel")) colorHex = "#3b82f6";
      else if (sedeDB.includes("olivos")) colorHex = "#f59e0b";

      return {
         id: cita.id,
         title: `${Normalizer.titleCase(citaSegura.paciente_nombre) || 'Paciente'}`,
         start: fechaConstruida.toISOString(),
         end: fechaFinConstruida.toISOString(),
         allDay: false,
         backgroundColor: colorHex,
         borderColor: colorHex,
         extendedProps: { ...cita }
      }
   });

   const eventosFeriados = FERIADOS_PERU.map(feriado => ({
      id: `feriado-${feriado.date}`,
      title: feriado.title,
      start: feriado.date,
      allDay: true,
      backgroundColor: "#0b8043",
      borderColor: "#0b8043",
      textColor: "#ffffff",
      display: "block",
      editable: false,
   }));

   const todosLosEventos = [...eventosFeriados, ...eventosMapeados];

   return (
      <div className="w-full min-h-[calc(100vh-6rem)] flex flex-col gap-4 animate-in fade-in duration-300">
         {errorMsg && (
            <div className="bg-red-50 text-red-600 border border-red-200 p-3 rounded-xl text-sm font-bold animate-in fade-in zoom-in-95 duration-200 w-full">
               ⚠️ {errorMsg}
            </div>
         )}
         <div className="flex flex-col lg:flex-row gap-4 w-full h-full flex-1">

         <div className="w-full lg:w-[210px] shrink-0 flex flex-col gap-4">
            <button
               onClick={() => abrirNuevaCita()}
               className="bg-white hover:bg-slate-50 text-slate-700 font-bold rounded-2xl px-5 py-4 text-sm transition flex items-center justify-center gap-3 shadow-[0_2px_15px_rgb(0,0,0,0.06)] border border-slate-100 active:scale-95"
            >
               <span className="text-3xl leading-none font-light text-blue-600 mb-1">+</span>
               <span className="text-base tracking-tight">Crear Cita</span>
            </button>

            <div className="bg-white p-5 rounded-2xl shadow-[0_2px_15px_rgb(0,0,0,0.03)] border border-slate-100 mini-calendar-wrapper">
               <FullCalendar
                  plugins={[dayGridPlugin, interactionPlugin]}
                  initialView="dayGridMonth"
                  headerToolbar={{ left: 'prev', center: 'title', right: 'next' }}
                  fixedWeekCount={false}
                  showNonCurrentDates={false}
                  dateClick={(arg) => {
                     if (mainCalendarRef.current) {
                        const api = mainCalendarRef.current.getApi();
                        api.gotoDate(arg.dateStr);
                        if (api.view.type !== 'timeGridDay') {
                           api.changeView('timeGridDay');
                        }
                     }
                  }}
                  height="auto"
                  locale="es"
               />
            </div>

            {usuarioActivo.rol === "ADMIN" && (
               <div className="bg-white p-5 rounded-2xl shadow-[0_2px_15px_rgb(0,0,0,0.03)] border border-slate-100 hidden lg:block">
                  <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Sedes</h3>
                  <div className="flex flex-col gap-3">
                     {Object.entries(COLOR_SEDE_HEX).map(([sede, colorHex]) => (
                        <label key={sede} className="flex items-center gap-3 cursor-pointer group">
                           <span className="w-4 h-4 rounded shadow-sm border border-slate-200 transition-transform group-hover:scale-110" style={{ backgroundColor: colorHex }} />
                           <span className="text-sm font-semibold text-slate-700">{sede}</span>
                        </label>
                     ))}
                  </div>
               </div>
            )}
         </div>

         <div className="flex-1 bg-white p-5 rounded-2xl shadow-[0_2px_15px_rgb(0,0,0,0.03)] border border-slate-100 flex flex-col h-[calc(100vh-6rem)] overflow-hidden calendar-container relative">
            <div className="w-full bg-white flex-1 flex flex-col h-full overflow-hidden">
               <div className="flex-1 h-full overflow-hidden">
                  <FullCalendar
                     ref={mainCalendarRef}
                     plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
                     initialView="timeGridDay"
                     headerToolbar={{
                        left: 'today prev,next',
                        center: 'title',
                        right: 'timeGridDay,timeGridWeek,dayGridMonth'
                     }}
                     slotMinTime="07:00:00"
                     slotMaxTime="21:00:00"
                     slotDuration="00:30:00"
                     slotLabelFormat={{ hour: 'numeric', minute: '2-digit', meridiem: 'short' }}

                     allDayText=""

                     // =======================================================
                     // LA MAGIA: Control Diferenciado por Vista
                     // =======================================================
                     dayMaxEvents={true} // Por defecto automático
                     views={{
                        dayGridMonth: {
                           dayMaxEvents: 2 // El mes se restringe a 2 para no deformar cajas
                        },
                        timeGridWeek: {
                           dayMaxEvents: false // La semana NO se restringe (adiós flechas feas)
                        },
                        timeGridDay: {
                           dayMaxEvents: false // El día NO se restringe (adiós flechas feas)
                        }
                     }}
                     // =======================================================

                     moreLinkText="más"
                     displayEventTime={true}
                     eventTimeFormat={{ hour: 'numeric', minute: '2-digit', meridiem: 'lowercase' }}

                     height="100%"
                     expandRows={true}

                     allDaySlot={true}
                     events={todosLosEventos}
                     dateClick={handleMainDateClick}
                     eventClick={handleEventClick}
                     editable={true}
                     droppable={true}
                     eventDrop={handleEventDrop}
                     locale="es"
                     nowIndicator={true}
                     buttonText={{
                        today: 'Hoy', timeGridDay: 'Día', timeGridWeek: 'Semana', dayGridMonth: 'Mes',
                     }}

                     dayHeaderContent={(arg) => {
                        const weekdayNames = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
                        const dayName = weekdayNames[arg.date.getUTCDay()].toUpperCase();

                        if (arg.view.type === 'dayGridMonth') {
                           return (
                              <div className="flex justify-center items-center py-2">
                                 <span className={`text-[11px] font-medium tracking-wider ${arg.isToday ? 'text-blue-600 font-bold' : 'text-slate-500'}`}>
                                    {dayName}
                                 </span>
                              </div>
                           );
                        } else {
                           const dayNumber = arg.date.getUTCDate();
                           return (
                              <div className="flex flex-col items-center justify-center py-1">
                                 <span className={`text-[10px] font-medium tracking-wider mb-1 ${arg.isToday ? 'text-blue-600' : 'text-slate-500'}`}>
                                    {dayName}
                                 </span>
                                 <div className={`w-10 h-10 flex items-center justify-center rounded-full ${arg.isToday ? 'bg-blue-600 text-white' : 'text-slate-700'}`}>
                                    <span className="text-2xl font-normal leading-none">{dayNumber}</span>
                                 </div>
                              </div>
                           );
                        }
                     }}
                  />
               </div>
            </div>
         </div>

         {modalAbierto && (
            <ModalCita
               citaAEditar={citaAEditar}
               fechaInicial={fechaInicial}
               onCerrar={() => setModalAbierto(false)}
               onGuardar={guardarCita}
            />
         )}

         {/* ESTILOS GLOBALES: Ajustes estéticos finales (Círculos y Centrado) */}
         <style suppressHydrationWarning>{`
        .fc { font-family: inherit !important; }
        .mini-calendar-wrapper .fc-toolbar-title { font-size: 0.9rem !important; font-weight: 700 !important; color: #334155; text-transform: capitalize; }
        .mini-calendar-wrapper .fc-button { background: transparent !important; border: none !important; color: #64748b !important; padding: 0 !important; box-shadow: none !important; }
        .mini-calendar-wrapper .fc-button:hover { color: #0f172a !important; background: transparent !important; }
        .mini-calendar-wrapper .fc-theme-standard td, .mini-calendar-wrapper .fc-theme-standard th { border: none !important; }
        .mini-calendar-wrapper .fc-col-header-cell { padding-bottom: 2px; }
        .mini-calendar-wrapper .fc-col-header-cell-cushion { font-size: 0.70rem; color: #94a3b8; font-weight: 600; text-transform: uppercase; text-decoration: none !important; }
        .mini-calendar-wrapper .fc-daygrid-day-frame { min-height: 28px !important; }
        .mini-calendar-wrapper .fc-daygrid-day-events, .mini-calendar-wrapper .fc-daygrid-day-bg { display: none !important; }
        .mini-calendar-wrapper .fc-daygrid-day-top { display: flex !important; justify-content: center !important; align-items: center !important; padding: 0 !important; margin: 0 !important; }
        .mini-calendar-wrapper .fc-daygrid-day-number { font-size: 0.70rem; font-weight: 600; color: #475569; margin: 1px auto; display: flex; justify-content: center; align-items: center; width: 22px; height: 22px; border-radius: 50%; text-decoration: none !important; transition: background-color 0.2s; }
        .mini-calendar-wrapper .fc-day-today .fc-daygrid-day-number { background-color: #1a73e8 !important; color: white !important; }
        .mini-calendar-wrapper .fc-daygrid-day:hover .fc-daygrid-day-number { background-color: #f1f5f9; cursor: pointer; }
        .mini-calendar-wrapper .fc-day-other { background: transparent !important; }
        
        .calendar-container .fc-toolbar-title { font-size: 1.25rem !important; font-weight: 600 !important; color: #1e293b; text-transform: capitalize; }
        .calendar-container .fc-button { background-color: #f8fafc !important; border-color: #e2e8f0 !important; color: #64748b !important; font-weight: 700; text-transform: capitalize; border-radius: 0.5rem; padding: 0.4rem 1rem; box-shadow: none !important; transition: all 0.2s ease; }
        .calendar-container .fc-button:hover { background-color: #f1f5f9 !important; color: #0f172a !important; }
        .calendar-container .fc-button-active { background-color: #e2e8f0 !important; color: #0f172a !important; box-shadow: inset 0 2px 4px 0 rgb(0 0 0 / 0.05) !important; }
        .calendar-container .fc-theme-standard td, .calendar-container .fc-theme-standard th { border-color: #f1f5f9; }
        
        .calendar-container .fc-col-header-cell-cushion { display: block; padding: 0 !important; width: 100%; text-decoration: none !important; }
        .calendar-container .fc-col-header-cell-cushion:hover { text-decoration: none !important; }
        .calendar-container .fc-timegrid-slot-label-cushion { font-size: 0.75rem; font-weight: 600; color: #64748b; }
        
        /* 1. CENTRADO DE NÚMEROS Y CÍRCULO AZUL EN LA VISTA MES */
        .calendar-container .fc-dayGridMonth-view .fc-daygrid-day-top { display: flex; justify-content: center; padding-top: 4px !important; padding-bottom: 0px !important; }
        .calendar-container .fc-dayGridMonth-view .fc-daygrid-day-number { font-size: 0.85rem; font-weight: 500; color: #475569; text-decoration: none; width: 28px; height: 28px; display: flex; justify-content: center; align-items: center; border-radius: 50%; margin: 2px; transition: background-color 0.2s; }
        .calendar-container .fc-dayGridMonth-view .fc-daygrid-day-number:hover { background-color: #f1f5f9; cursor: pointer; }
        .calendar-container .fc-dayGridMonth-view .fc-day-today .fc-daygrid-day-number { background-color: #2563eb !important; color: white !important; font-weight: 700; }
        
        .calendar-container .fc-daygrid-dot-event { background: transparent !important; border: none !important; font-size: 0.75rem; font-weight: 600; color: #334155 !important; cursor: pointer; transition: opacity 0.2s; margin-bottom: 1px !important; margin-top: 1px !important; padding: 0 !important;}
        .calendar-container .fc-daygrid-dot-event:hover { opacity: 0.7; background: #f8fafc !important; border-radius: 4px; }
        .calendar-container .fc-daygrid-event-dot { border-width: 4px !important; margin-right: 6px; }

        .calendar-container .fc-daygrid-block-event { border: none !important; border-radius: 4px; font-size: 0.70rem; font-weight: 600; padding: 1px 4px !important; box-shadow: 0 1px 2px rgba(0,0,0,0.1); margin-bottom: 1px !important; margin-top: 1px !important; }
        .calendar-container .fc-daygrid-block-event .fc-event-main { color: white !important; }

        .calendar-container .fc-daygrid-more-link { font-size: 0.70rem !important; font-weight: 700; color: #3b82f6; margin-left: 6px; margin-top: 1px; display: block; text-align: center; }

        .calendar-container .fc-v-event { border: none; border-radius: 6px; padding: 4px; font-size: 0.75rem; font-weight: 600; color: white; box-shadow: 0 2px 8px rgba(0,0,0,0.08); cursor: pointer; transition: transform 0.2s, opacity 0.2s; }
        .calendar-container .fc-v-event:hover { transform: translateY(-2px); opacity: 0.9; }
        .calendar-container .fc-v-event .fc-event-main { color: white !important; }
        
        .calendar-container .fc-day-today, .calendar-container .fc-timegrid-col.fc-day-today { background-color: #f8fafc !important; }
        .fc-theme-standard .fc-now-indicator-line { border-color: #ea4335 !important; border-width: 2px !important; }
        .fc-theme-standard .fc-now-indicator-arrow { border-color: transparent transparent transparent #ea4335 !important; border-width: 5px !important; margin-top: -5px !important; }
      `}</style>
         </div>
      </div>
   );
}
