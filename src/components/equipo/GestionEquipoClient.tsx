"use client";

import { useState } from "react";
import ModalUsuario from "./ModalUsuario";
import ModalResetClave from "./ModalResetClave";
import { eliminarUsuarioAction, eliminarFisicoUsuarioAction } from "@/actions/equipo.actions";

export default function GestionEquipoClient({ usuariosIniciales }: { usuariosIniciales: any[] }) {
  const [modalUsuario, setModalUsuario] = useState<{ isOpen: boolean; usuarioAEditar?: any }>({ isOpen: false });
  const [modalReset, setModalReset] = useState<{ isOpen: boolean; usuario?: any }>({ isOpen: false });
  const [procesandoId, setProcesandoId] = useState<string | null>(null);
  
  const [usuarioDesactivar, setUsuarioDesactivar] = useState<any | null>(null);
  const [usuarioEliminarFisico, setUsuarioEliminarFisico] = useState<any | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [errorModal, setErrorModal] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDesactivarClick = (u: any) => {
    setErrorMsg("");
    setUsuarioDesactivar(u);
  };

  const confirmarDesactivar = async () => {
    if (!usuarioDesactivar) return;
    
    setProcesandoId(usuarioDesactivar.id);
    setErrorMsg("");
    
    const res = await eliminarUsuarioAction(usuarioDesactivar.id);
    
    if (!res.success) {
      setErrorMsg("Error: " + res.error);
      setProcesandoId(null);
    } else {
      setProcesandoId(null);
      setUsuarioDesactivar(null);
    }
  };

  const handleEliminarFisicoClick = (u: any) => {
    setErrorModal("");
    setUsuarioEliminarFisico(u);
  };

  const confirmarEliminarFisico = async () => {
    if (!usuarioEliminarFisico) return;
    
    setIsDeleting(true);
    setErrorModal("");
    
    try {
      const res = await eliminarFisicoUsuarioAction(usuarioEliminarFisico.id);
      
      if (res.success) {
        setUsuarioEliminarFisico(null);
      } else {
        setErrorModal(res.error || "Ocurrió un error al eliminar.");
      }
    } catch (err: any) {
      setErrorModal(err.message || "Error de red al intentar eliminar.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div>
      <div className="flex justify-end mb-4">
        <button 
          onClick={() => setModalUsuario({ isOpen: true })}
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-6 rounded-xl shadow-md transition-all flex items-center gap-2"
        >
          <span className="text-xl leading-none">+</span>
          Nuevo Usuario
        </button>
      </div>

      {errorMsg && (
        <div className="mb-4 bg-red-50 text-red-600 border border-red-200 p-3 rounded-xl text-sm font-bold animate-in fade-in zoom-in-95 duration-200">
          ⚠️ {errorMsg}
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-100 text-xs uppercase tracking-widest text-slate-500 font-black">
              <th className="px-6 py-4">Usuario</th>
              <th className="px-6 py-4">Rol</th>
              <th className="px-6 py-4">Estado</th>
              <th className="px-6 py-4 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {usuariosIniciales.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50/50 transition-colors group">
                <td className="px-6 py-4">
                  <div className="font-bold text-slate-800">{u.nombre}</div>
                  <div className="text-sm text-slate-500">{u.email}</div>
                </td>
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    u.rol === 'ADMIN' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                  }`}>
                    {u.rol}
                  </span>
                </td>
                <td className="px-6 py-4">
                  {u.isActive ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      Activo
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-500">
                      <span className="w-2 h-2 rounded-full bg-red-500"></span>
                      Inactivo
                    </span>
                  )}
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => setModalUsuario({ isOpen: true, usuarioAEditar: u })}
                      className="text-slate-400 hover:text-blue-600 font-bold text-xs bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm transition-all"
                    >
                      Editar
                    </button>
                    <button 
                      onClick={() => setModalReset({ isOpen: true, usuario: u })}
                      className="text-slate-400 hover:text-orange-600 font-bold text-xs bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm transition-all"
                    >
                      Llave
                    </button>
                    <button 
                      onClick={() => handleDesactivarClick(u)}
                      disabled={procesandoId === u.id || !u.isActive}
                      className="text-slate-400 hover:text-red-600 font-bold text-xs bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm transition-all disabled:opacity-50"
                    >
                      {procesandoId === u.id ? "⏳" : "Desactivar"}
                    </button>
                    <button
                      onClick={() => handleEliminarFisicoClick(u)}
                      disabled={procesandoId === u.id}
                      className="text-slate-400 hover:text-red-700 hover:bg-red-50 font-bold text-xs bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm transition-all disabled:opacity-50 flex items-center gap-1"
                      title="Eliminar Físicamente"
                    >
                      🗑️ <span className="hidden lg:inline">Eliminar</span>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalUsuario.isOpen && (
        <ModalUsuario 
          usuario={modalUsuario.usuarioAEditar} 
          onCerrar={() => setModalUsuario({ isOpen: false })} 
        />
      )}

      {modalReset.isOpen && (
        <ModalResetClave 
          usuario={modalReset.usuario} 
          onCerrar={() => setModalReset({ isOpen: false })} 
        />
      )}

      {/* Modal Custom de Confirmación para Desactivar Usuario */}
      {usuarioDesactivar && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm animate-in zoom-in-95 duration-200 text-center">
            <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h3 className="text-lg font-black text-slate-800 mb-2">¿Desactivar usuario?</h3>
            <p className="text-sm text-slate-500 font-medium mb-6">
              Estás a punto de desactivar a <strong className="text-slate-700">{usuarioDesactivar.nombre}</strong>. Al desactivarlo, su historial se mantendrá intacto pero no podrá iniciar sesión en el sistema.
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => setUsuarioDesactivar(null)} 
                disabled={!!procesandoId}
                className="flex-1 py-3 text-sm font-bold text-slate-500 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all"
              >
                Cancelar
              </button>
              <button 
                onClick={confirmarDesactivar} 
                disabled={!!procesandoId}
                className="flex-1 py-3 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl shadow-md transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {procesandoId ? "⏳ Procesando..." : "Desactivar"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Custom de Confirmación para Eliminación Física */}
      {usuarioEliminarFisico && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm animate-in zoom-in-95 duration-200 text-center">
            <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl">🗑️</span>
            </div>
            <h3 className="text-lg font-black text-slate-800 mb-2">¿Eliminar permanentemente?</h3>
            <p className="text-sm text-slate-500 font-medium mb-6">
              Estás a punto de eliminar permanentemente a <strong className="text-slate-700">{usuarioEliminarFisico.nombre}</strong>. Sus pacientes no se borrarán, pero quedarán <strong className="text-red-500">'Sin Asignar'</strong> para que el Administrador los reasigne.
            </p>
            
            {errorModal && (
              <div className="mb-4 bg-red-50 text-red-600 border border-red-200 p-3 rounded-xl text-sm font-bold text-left">
                ⚠️ {errorModal}
              </div>
            )}
            
            <div className="flex gap-3">
              <button 
                onClick={() => setUsuarioEliminarFisico(null)} 
                disabled={isDeleting}
                className="flex-1 py-3 text-sm font-bold text-slate-500 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all disabled:opacity-50"
              >
                Cancelar
              </button>
              <button 
                onClick={confirmarEliminarFisico} 
                disabled={isDeleting}
                className="flex-1 py-3 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl shadow-md transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isDeleting ? "⏳ Eliminando..." : "Confirmar Eliminación"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
