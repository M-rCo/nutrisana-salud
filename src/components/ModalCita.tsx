"use client";

import { useState, useEffect } from "react";
import { Cita, Paciente } from "../types";
import { getPacientes } from "../actions/paciente.actions";
import { eliminarCitaAction } from "../actions/citas.actions";

// ─── Staff oficial Nutrisana Salud (Fase 11.1) ───────────────────────────────
export const STAFF_OFICIAL = [
  "Lic. Margarita",
  "Lic. Flor",
  "Lic. Ximena",
  "Lic. Jessica",
];

export const SEDES = [
  "San Borja",
  "San Miguel",
  "Los Olivos",
  "Virtual",
];

export const TIPOS_CITA: ("Primera Vez" | "Control")[] = ["Primera Vez", "Control"];

// ─────────────────────────────────────────────────────────────────────────────
interface ModalCitaProps {
  citaAEditar?: Cita;
  fechaInicial?: string;
  onCerrar: () => void;
  onGuardar: (cita: Cita) => void;
}

const hoy = new Date().toISOString().split("T")[0];

export default function ModalCita({ citaAEditar, fechaInicial, onCerrar, onGuardar }: ModalCitaProps) {
  const esEdicion = !!citaAEditar;
  const [isDeleting, setIsDeleting] = useState(false);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const confirmarEliminacion = async () => {
    if (!citaAEditar?.id) return;
    setIsDeleting(true);
    try {
      const res = await eliminarCitaAction(citaAEditar.id);
      if (res.success) {
        onCerrar(); // Cierra el modal y refresca (vía revalidatePath)
      } else {
        setErrorMsg("Error al eliminar: " + res.error);
      }
    } catch (err: any) {
      setErrorMsg("Fallo del servidor: " + err.message);
    } finally {
      setIsDeleting(false);
      setShowConfirmDelete(false);
    }
  };

  const [form, setForm] = useState<Cita>({
    id: citaAEditar?.id ?? crypto.randomUUID(),
    paciente_id: citaAEditar?.paciente_id ?? "",
    paciente_nombre: citaAEditar?.paciente_nombre ?? "",
    fecha: citaAEditar?.fecha ?? fechaInicial ?? hoy,
    hora: citaAEditar?.hora ?? "09:00",
    tipo_cita: citaAEditar?.tipo_cita ?? "Primera Vez",
    nutricionista_asignado: citaAEditar?.nutricionista_asignado ?? STAFF_OFICIAL[0],
    sede: citaAEditar?.sede ?? "San Borja",
  });

  // Fase 11.2: Estados para Autocomplete
  const [pacientes, setPacientes] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState(citaAEditar?.paciente_nombre ?? "");
  const [showDropdown, setShowDropdown] = useState(false);

  // Carga inicial de pacientes desde Prisma (Server Action)
  useEffect(() => {
    const fetchPacientes = async () => {
      try {
        const response = await getPacientes();
        if (!response.success) throw new Error(response.error);
        if (response.data) {
          setPacientes(response.data);
        }
      } catch (err) {
        console.error("Error cargando pacientes para agenda:", err);
      }
    };
    fetchPacientes();
  }, []);

  const set = (campo: keyof Cita, valor: string) =>
    setForm(prev => ({ ...prev, [campo]: valor }));

  // Lógica de filtrado (sin tildes)
  const normalize = (str: string) => 
    str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

  const sugerencias = searchTerm.trim() === "" 
    ? [] 
    : pacientes.filter(p => normalize(p.nombre).includes(normalize(searchTerm)));

  const handleSeleccionarPaciente = (p: any) => {
    setForm(prev => ({
      ...prev,
      paciente_id: p.id,
      paciente_nombre: p.nombre
    }));
    setSearchTerm(p.nombre);
    setShowDropdown(false);
  };

  const handleGuardar = () => {
    setErrorMsg("");
    if (!form.paciente_nombre.trim() || !form.fecha || !form.hora) {
      setErrorMsg("Por favor completa los campos obligatorios: Paciente, Fecha y Hora.");
      return;
    }
    onGuardar(form);
  };

  const inputCls = "w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-400 bg-white";

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg border border-slate-200 overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-gradient-to-r from-emerald-50 to-white">
          <div>
            <h2 className="text-lg font-black text-slate-800">
              {esEdicion ? "✏️ Editar Cita" : "📅 Nueva Cita"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {esEdicion ? `Modificando cita de ${citaAEditar.paciente_nombre}` : "Agendar una nueva consulta"}
            </p>
          </div>
          <button onClick={onCerrar} className="text-slate-400 hover:text-slate-700 text-2xl transition font-bold">×</button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">

          {errorMsg && (
            <div className="bg-red-50 text-red-600 border border-red-200 p-3 rounded-xl text-sm font-bold animate-in fade-in zoom-in-95 duration-200">
              ⚠️ {errorMsg}
            </div>
          )}

          {/* Paciente con Autocomplete (Fase 11.2) */}
          <div className="relative">
            <label className="block text-xs font-bold text-slate-600 mb-1">Paciente *</label>
            <input
              type="text"
              placeholder="Buscar paciente en el sistema..."
              value={searchTerm}
              onChange={e => {
                setSearchTerm(e.target.value);
                set("paciente_nombre", e.target.value);
                set("paciente_id", ""); // Limpiar ID si edita manualmente
                setShowDropdown(true);
              }}
              onFocus={() => setShowDropdown(true)}
              className={inputCls}
            />
            {/* Dropdown de Sugerencias */}
            {showDropdown && searchTerm.trim().length > 0 && (
              <ul className="absolute z-50 w-full mt-1 bg-white border border-slate-200 shadow-xl rounded-lg max-h-48 overflow-y-auto animate-in zoom-in-95 duration-100">
                {sugerencias.length > 0 ? (
                  sugerencias.map(p => (
                    <li
                      key={p.id}
                      onClick={() => handleSeleccionarPaciente(p)}
                      className="p-3 text-sm text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 cursor-pointer border-b border-slate-50 last:border-0 font-medium"
                    >
                      <span className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-slate-100 text-[10px] flex items-center justify-center text-slate-500 font-bold">
                          {p.nombre.charAt(0)}
                        </span>
                        {p.nombre}
                      </span>
                    </li>
                  ))
                ) : (
                  <li className="p-4 text-xs text-slate-400 italic text-center">
                    Paciente no encontrado
                  </li>
                )}
              </ul>
            )}
          </div>

          {/* Fecha + Hora */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Fecha *</label>
              <input
                type="date"
                value={form.fecha}
                onChange={e => set("fecha", e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Hora *</label>
              <input
                type="time"
                value={form.hora}
                onChange={e => set("hora", e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          {/* Tipo de cita */}
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Tipo de Cita</label>
            <select value={form.tipo_cita} onChange={e => set("tipo_cita", e.target.value)} className={inputCls}>
              {TIPOS_CITA.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>

          {/* Nutricionista */}
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Nutricionista Asignada</label>
            <select value={form.nutricionista_asignado} onChange={e => set("nutricionista_asignado", e.target.value)} className={inputCls}>
              {STAFF_OFICIAL.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>

          {/* Sede */}
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Sede</label>
            <select value={form.sede} onChange={e => set("sede", e.target.value)} className={inputCls}>
              {SEDES.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>

        </div>

          {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-t border-slate-100 bg-slate-50">
          {esEdicion ? (
            <button 
              type="button" 
              onClick={() => setShowConfirmDelete(true)}
              disabled={isDeleting}
              className="text-red-600 hover:bg-red-50 border border-red-200 font-bold px-4 py-2.5 rounded-xl transition-colors text-sm flex items-center gap-2"
            >
              {isDeleting ? "⏳..." : "🗑️ Eliminar"}
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-3">
            <button onClick={onCerrar} disabled={isDeleting} className="px-4 py-2 text-sm font-bold text-slate-500 hover:text-slate-800 transition">
              Cancelar
            </button>
            <button
              onClick={handleGuardar}
              disabled={isDeleting}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2 rounded-xl text-sm font-black shadow-md transition"
            >
              {esEdicion ? "💾 Guardar Cambios" : "✅ Agendar Cita"}
            </button>
          </div>
        </div>
      </div>

      {/* MODAL DE CONFIRMACIÓN DE ELIMINACIÓN DE CITA */}
      {showConfirmDelete && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm text-center animate-in zoom-in-95 duration-200">
            <div className="mx-auto w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-4">
              <span className="text-3xl text-red-500">🗑️</span>
            </div>
            <h3 className="text-lg font-black text-slate-800 mb-2">¿Eliminar cita?</h3>
            <p className="text-sm text-slate-500 mb-6">Esta acción borrará la cita del calendario. No se puede deshacer.</p>
            
            <div className="flex gap-3">
              <button 
                onClick={() => setShowConfirmDelete(false)}
                disabled={isDeleting}
                className="flex-1 px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-all disabled:opacity-50"
              >
                Mantener
              </button>
              <button 
                onClick={confirmarEliminacion}
                disabled={isDeleting}
                className="flex-1 px-4 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-lg shadow-red-600/20 transition-all disabled:opacity-50 flex justify-center items-center gap-2"
              >
                {isDeleting ? "⏳ Eliminando..." : "Eliminar"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
