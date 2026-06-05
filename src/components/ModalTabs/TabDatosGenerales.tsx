"use client";

import { STAFF_OFICIAL } from "../ModalCita";

interface TabDatosGeneralesProps {
  // Soportamos las nuevas props de React Hook Form
  register?: any;
  watch?: any;
  setValue?: any;
  errors?: any;
  
  // Mantenemos por retrocompatibilidad temporal si algún otro parent no ha migrado
  datosFormulario?: any;
  manejarCambio?: (campo: string, valor: any) => void;
}

export default function TabDatosGenerales({ register, watch, datosFormulario, manejarCambio }: TabDatosGeneralesProps) {
  
  // Utilidad para extraer el valor actual sea de RHF o Vanilla State
  const getValue = (campo: string) => watch ? watch(campo) : datosFormulario?.[campo];
  const isVirtual = getValue("tipo_consulta") === "Virtual";

  // Utilidad para inyectar registro RHF o fallback onChange (Vanilla)
  const bindField = (name: string, isRequired = false) => {
    if (register) {
      return register(name, { required: isRequired });
    }
    return {
      name,
      value: datosFormulario?.[name] || "",
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => manejarCambio?.(name, e.target.value),
      required: isRequired
    };
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-in slide-in-from-right-4 duration-300">
      <div className="space-y-5">
        <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b pb-2">Identidad</h3>
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1">DNI *</label>
          <input 
            type="text" 
            {...bindField("dni")} 
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500" 
          />
        </div>
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1">Nombre Completo *</label>
          <input 
            type="text" 
            {...bindField("nombre", true)} 
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500" 
          />
        </div>
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1">Correo Electrónico *</label>
          <input 
            type="email" 
            {...bindField("email", true)} 
            placeholder="paciente@correo.com"
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500" 
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Sexo</label>
            <select {...bindField("sexo")} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500">
              <option>Masculino</option>
              <option>Femenino</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Celular</label>
            <input type="tel" {...bindField("celular")} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Fecha Nacimiento *</label>
            <input type="date" {...bindField("fecha_nacimiento", true)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500" />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Edad (Autocalc)</label>
            <input type="number" readOnly {...bindField("edad")} className="w-full border border-slate-200 bg-slate-100 rounded-lg px-3 py-2 text-sm text-slate-500 cursor-not-allowed" />
          </div>
        </div>
      </div>

      <div className="space-y-5">
        <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b pb-2">Clínica</h3>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1">Tipo de Consulta</label>
          <select
            {...bindField("tipo_consulta")}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500"
          >
            <option>Presencial</option>
            <option>Virtual</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1">Plan Adquirido</label>
          <select
            {...bindField("planAdquirido")}
            className="w-full border-2 border-emerald-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 bg-emerald-50 text-emerald-900 font-semibold"
          >
            <option value="">Sin plan asignado (Por defecto)</option>
            <option value="Consulta">Consulta (1 cita sin dieta)</option>
            <option value="Plan mensual ligero">Plan mensual ligero (3 citas y 2 dietas)</option>
            <option value="Plan mensual intensivo">Plan mensual intensivo (5 citas y 4 dietas)</option>
            <option value="Plan bimestral ligero">Plan bimestral ligero (5 citas y 4 dietas)</option>
            <option value="Plan bimestral intensivo">Plan bimestral intensivo (9 citas y 8 dietas)</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1">📅 Fecha de Evaluación</label>
          <input
            type="date"
            {...bindField("fecha_evaluacion")}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {isVirtual ? (
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-600 font-semibold">🌐 No aplica sede para modalidad Virtual</p>
          </div>
        ) : (
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Local / Sede Atendida *</label>
            <select
              {...bindField("local")}
              className="w-full border-2 border-emerald-300 rounded-lg px-3 py-3 text-base font-bold text-emerald-900 bg-emerald-50 focus:ring-2 focus:ring-emerald-500 shadow-sm"
            >
              <option value="San Borja">📍 San Borja (InBody 770S)</option>
              <option value="San Miguel">📍 San Miguel (InBody 120)</option>
              <option value="Los Olivos">📍 Los Olivos (Tanita BC 568)</option>
            </select>
          </div>
        )}

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1">Licenciada a cargo *</label>
          <select {...bindField("nutricionista_asignado")} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500">
            {STAFF_OFICIAL.map((s: string) => <option key={s}>{s}</option>)}
          </select>
        </div>
      </div>
    </div>
  );
}
