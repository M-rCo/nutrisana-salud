"use client";

import { useState, useEffect } from "react";
import { Paciente, Usuario } from "../types";
import { usuarios_mock } from "../data/mockData";
import ModalNuevoPaciente from "./ModalNuevoPaciente";
import { Normalizer } from "@/utils/textNormalizer";

// Importamos los Server Actions conectados a Prisma
import { getPacientes, eliminarPacienteBD, actualizarNutricionistaBD } from "@/actions/paciente.actions";
import LoaderClinico from "./ui/LoaderClinico";

interface ListaPacientesProps {
  pacientes: Paciente[];
  usuarioActivo: Usuario;
  onSeleccionarPaciente: (paciente: Paciente | any) => void;
}

export default function ListaPacientes({ usuarioActivo, onSeleccionarPaciente }: ListaPacientesProps) {

  // Estados principales conectados al Backend
  const [pacientesReactivos, setPacientesReactivos] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorData, setErrorData] = useState<string | null>(null);

  // Estados de interactividad y modales
  const [mostrarModal, setMostrarModal] = useState(false);
  const [mensajeExito, setMensajeExito] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  // ── MODAL DE CONFIRMACIÓN DE BAJA ────────────────────────────────────────
  const [pacienteAEliminar, setPacienteAEliminar] = useState<{ id: string; nombre: string } | null>(null);
  const [eliminando, setEliminando] = useState(false);
  const [errorModal, setErrorModal] = useState<string | null>(null);

  // Obtener pacientes mediante Server Actions al montar el componente
  useEffect(() => {
    const obtenerPacientesBackend = async () => {
      try {
        setCargando(true);
        setErrorData(null);

        const respuesta = await getPacientes();

        if (!respuesta.success) {
          throw new Error(respuesta.error || "Ocurrió un problema al obtener el directorio.");
        }

        if (respuesta.data) {
          setPacientesReactivos(respuesta.data);
        }
      } catch (err: any) {
        console.error("Error obteniendo los pacientes del Backend:", err);
        setErrorData("No pudimos establecer conexión con el Directorio Clínico. Intente nuevamente.");
      } finally {
        setCargando(false);
      }
    };

    obtenerPacientesBackend();
  }, []);

  const manejarGuardadoExitoso = (nuevoPacienteBd: any) => {
    setPacientesReactivos(prev => [
      {
        id: nuevoPacienteBd.id,
        nombre: nuevoPacienteBd.nombre,
        dni: nuevoPacienteBd.dni || "",
        edad: nuevoPacienteBd.edad || 0,
        sedePrimaria: nuevoPacienteBd.sedePrimaria || "VIRTUAL",
        nutricionistaAsignado: usuarioActivo.nombre
      },
      ...prev
    ]);

    setMensajeExito("¡Expediente de paciente dado de alta exitosamente!");
    setTimeout(() => setMensajeExito(""), 4000);
    setMostrarModal(false);
  };

  // LOGICA RBAC
  const pacientesAutorizados = usuarioActivo.rol === "ADMIN"
    ? pacientesReactivos
    : pacientesReactivos.filter(p => p.nutricionistaAsignado === usuarioActivo.nombre);

  // OMNI-BUSCADOR
  const pacientesFiltrados = pacientesAutorizados.filter(p => {
    const termino = searchTerm.toLowerCase();
    const coincideNombre = p.nombre?.toLowerCase().includes(termino) || false;
    const coincideDni = p.dni?.includes(termino) || false;
    return coincideNombre || coincideDni;
  });

  // LOGICA ASIGNACIÓN
  const manejarReasignacion = async (pacienteId: string, nuevoNutricionistaNombre: string) => {
    try {
      const nutriSeleccionado = usuarios_mock.find(u => u.nombre === nuevoNutricionistaNombre);
      if (!nutriSeleccionado) throw new Error("Nutricionista no válido.");

      const respuesta = await actualizarNutricionistaBD(pacienteId, nutriSeleccionado.nombre, nutriSeleccionado.email);

      if (!respuesta.success) {
        throw new Error(respuesta.error);
      }

      setPacientesReactivos(prev =>
        prev.map(p => p.id === pacienteId ? { ...p, nutricionistaAsignado: nuevoNutricionistaNombre } : p)
      );

      setMensajeExito("¡Nutricionista reasignado exitosamente!");
      setTimeout(() => setMensajeExito(""), 3000);
    } catch (error: any) {
      console.error("Error al actualizar nutricionista:", error);
      setMensajeExito("");
      setErrorData(`Error al reasignar: ${error.message}`);
      setTimeout(() => setErrorData(null), 4000);
    }
  };

  // ── LÓGICA DE SOFT DELETE con Modal ──────────────────────────────────────
  const confirmarEliminacion = async () => {
    if (!pacienteAEliminar) return;
    setEliminando(true);
    setErrorModal(null);

    try {
      const respuesta = await eliminarPacienteBD(pacienteAEliminar.id);

      if (!respuesta.success) {
        setErrorModal(respuesta.error || "No se pudo dar de baja al paciente. Inténtalo de nuevo.");
        return;
      }

      // Optimistic UI: remover de la lista local
      setPacientesReactivos(prev => prev.filter(p => p.id !== pacienteAEliminar.id));
      setPacienteAEliminar(null);
      setMensajeExito(`Paciente ${Normalizer.titleCase(pacienteAEliminar.nombre)} dado de baja correctamente.`);
      setTimeout(() => setMensajeExito(""), 4000);
    } catch (err: any) {
      console.error("[ListaPacientes] Error al dar de baja:", err);
      setErrorModal("Error inesperado del servidor. Por favor, recarga e inténtalo de nuevo.");
    } finally {
      setEliminando(false);
    }
  };

  return (
    <div className="bg-white p-8 rounded-2xl border border-gray-100 h-full overflow-y-auto pr-2 custom-scrollbar shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 border-b border-gray-50 pb-6 gap-6">
        <div className="flex flex-col">
          <h2 className="text-2xl font-black text-slate-800 tracking-tight flex items-center gap-3">
            Directorio de Pacientes
          </h2>
          <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-1">Gestión de Expedientes Clínicos</p>
        </div>

        {/* BUSCADOR */}
        <div className="relative w-full md:w-80">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">🔍</span>
          <input
            type="text"
            placeholder="Buscar paciente..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-gray-100 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#00C853]/20 focus:border-[#00C853] transition-all"
          />
        </div>

        {usuarioActivo.rol === "ADMIN" && (
          <button
            onClick={() => setMostrarModal(true)}
            className="bg-[#00C853] text-white px-6 py-2.5 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-green-600 transition shadow-sm hover:shadow-md active:scale-95 whitespace-nowrap"
          >
            + Nuevo Paciente
          </button>
        )}
      </div>

      {cargando ? (
        <LoaderClinico mensaje="Conectando al servidor clínico..." />
      ) : errorData ? (
        <div className="text-center py-16 bg-red-50/50 rounded-2xl border border-red-100/50">
          <p className="text-red-600 font-bold mb-2">⚠️ Advertencia del Sistema</p>
          <p className="text-sm text-red-500/80">{errorData}</p>
        </div>
      ) : pacientesReactivos.length === 0 ? (
        <div className="text-center py-16 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
          <p className="text-sm font-medium text-slate-500">No hay pacientes registrados en la base de datos actual.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="px-5 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Paciente</th>
                  <th className="px-5 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Edad</th>
                  <th className="px-5 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Sede / Origen</th>
                  <th className="px-5 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    {usuarioActivo.rol === "ADMIN" ? "Asignado a" : "Nutricionista"}
                  </th>
                  <th className="px-5 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Estado</th>
                  <th className="px-5 py-4 text-center text-xs font-semibold text-slate-500 uppercase tracking-wider">Acción</th>
                </tr>
              </thead>
              {pacientesFiltrados.length === 0 && (
                <tbody>
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-slate-500 text-sm">
                      No se encontraron pacientes para "{searchTerm}"
                    </td>
                  </tr>
                </tbody>
              )}
              <tbody className="divide-y divide-slate-50">
                {pacientesFiltrados.map((paciente) => (
                  <tr key={paciente.id} className="border-b border-slate-50 hover:bg-slate-50/80 transition-colors group">
                    <td
                      className="px-5 py-4 font-bold text-slate-700 flex items-center gap-3 cursor-pointer text-xs"
                      onClick={() => onSeleccionarPaciente(paciente)}
                    >
                      <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center text-[10px] font-black group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                        {paciente.nombre ? Normalizer.titleCase(paciente.nombre).charAt(0) : "P"}
                      </div>
                      <span className="group-hover:text-emerald-600 transition-colors">{Normalizer.titleCase(paciente.nombre)}</span>
                    </td>
                    <td className="px-5 py-4 text-xs font-medium text-slate-500">{paciente.edad} años</td>

                    <td className="px-5 py-4 text-xs font-bold text-slate-600">
                      <span className="bg-slate-100 text-slate-600 px-2.5 py-1 rounded-md tracking-wide">
                        {paciente.sedePrimaria?.replace('_', ' ') || "No Registrada"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      {usuarioActivo.rol === "ADMIN" ? (
                        <div className="flex flex-col gap-1">
                          {!paciente.nutricionistaAsignado && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-black text-red-600 bg-red-50 border border-red-200 px-2 py-0.5 rounded-md uppercase tracking-widest w-fit mb-1">
                              ⚠️ Sin Asignar
                            </span>
                          )}
                          <select
                            value={paciente.nutricionistaAsignado || ""}
                            onChange={(e) => manejarReasignacion(paciente.id, e.target.value)}
                            className="bg-slate-50 border border-slate-200 text-slate-700 text-[10px] font-black uppercase tracking-wider rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-[#00C853]/20"
                          >
                            <option value="" disabled>-- Asignar Nutricionista --</option>
                            {usuarios_mock.filter(u => u.rol === "NUTRICIONISTA").map(nutri => (
                              <option key={nutri.id} value={nutri.nombre}>{nutri.nombre}</option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest flex items-center gap-2">
                          <div className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-[8px] font-black text-slate-400">
                            {paciente.nutricionistaAsignado?.charAt(0) || "N"}
                          </div>
                          {paciente.nutricionistaAsignado || <span className="text-red-500">⚠️ Sin Asignar</span>}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-bold">
                        ACTIVO
                      </span>
                    </td>
                    <td className="px-5 py-4 text-center">
                      <div className="flex items-center justify-center gap-4">
                        <button
                          onClick={() => onSeleccionarPaciente(paciente)}
                          className="text-slate-400 hover:text-emerald-600 hover:underline font-black text-[10px] uppercase tracking-wider transition-all"
                        >
                          Ver Expediente
                        </button>
                        {/* Botón Dar de Baja — abre Modal premium (solo ADMIN) */}
                        {usuarioActivo.rol === "ADMIN" && (
                          <button
                            id={`btn-baja-${paciente.id}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setErrorModal(null);
                              setPacienteAEliminar({ id: paciente.id, nombre: paciente.nombre });
                            }}
                            className="text-slate-300 hover:text-red-500 transition-colors p-1 rounded-lg hover:bg-red-50"
                            title="Dar de baja al paciente"
                          >
                            🗑️
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL CLÍNICO — Nuevo Paciente */}
      {mostrarModal && (
        <ModalNuevoPaciente
          onCerrar={() => setMostrarModal(false)}
          onGuardadoExitoso={manejarGuardadoExitoso}
        />
      )}

      {/* ── MODAL PREMIUM DE CONFIRMACIÓN DE BAJA CLÍNICA ─────────────────── */}
      {pacienteAEliminar && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-baja-titulo"
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => { if (!eliminando) setPacienteAEliminar(null); }}
          />

          {/* Card del Modal */}
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-8 flex flex-col gap-6 animate-in zoom-in-95 duration-200">

            {/* Ícono de advertencia */}
            <div className="flex items-center justify-center">
              <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
                </svg>
              </div>
            </div>

            {/* Título y descripción */}
            <div className="text-center">
              <h3 id="modal-baja-titulo" className="text-xl font-black text-slate-800 tracking-tight mb-2">
                ¿Dar de baja al paciente?
              </h3>
              <p className="text-slate-500 text-sm leading-relaxed">
                Estás a punto de dar de baja a{" "}
                <span className="font-black text-slate-700">
                  {Normalizer.titleCase(pacienteAEliminar.nombre)}
                </span>
                . Su expediente clínico será marcado como{" "}
                <span className="font-bold text-red-600">INACTIVO</span>{" "}
                y dejará de aparecer en el directorio. Sus datos se preservan para auditoría.
              </p>
            </div>

            {/* Error inline del modal */}
            {errorModal && (
              <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-start gap-3">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-red-500 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                </svg>
                <p className="text-xs font-semibold text-red-700">{errorModal}</p>
              </div>
            )}

            {/* Separador */}
            <div className="h-px bg-slate-100" />

            {/* Botones de acción */}
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                id="btn-cancelar-baja"
                onClick={() => { setPacienteAEliminar(null); setErrorModal(null); }}
                disabled={eliminando}
                className="flex-1 py-3 px-5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm rounded-xl transition-all active:scale-[0.98] disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                id="btn-confirmar-baja"
                onClick={confirmarEliminacion}
                disabled={eliminando}
                className="flex-1 py-3 px-5 bg-red-600 hover:bg-red-700 text-white font-bold text-sm rounded-xl shadow-md shadow-red-600/20 transition-all active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {eliminando ? (
                  <>
                    <svg className="animate-spin w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Procesando...
                  </>
                ) : (
                  "Confirmar Baja"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MENSAJE TOAST DE ÉXITO */}
      {mensajeExito && (
        <div className="fixed bottom-6 right-6 bg-slate-800 text-white px-6 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-in slide-in-from-bottom-5 z-50">
          <span className="text-xl text-[#00C853]">✓</span>
          <p className="font-bold text-sm tracking-wide">{mensajeExito}</p>
        </div>
      )}
    </div>
  );
}
