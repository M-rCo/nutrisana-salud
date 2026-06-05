import React, { useState } from 'react';
import { agendarCita, reprogramarCita, eliminarCitaAction } from '@/actions/citas.actions';

interface ModalAgendarCitaProps {
  pacienteId: string;
  nutricionistaId: string;
  citaExistente?: any; // Si se pasa, es modo edición
  onClose: () => void;
  onSuccess: (mensaje: string) => void;
}

export default function ModalAgendarCita({ pacienteId, nutricionistaId, citaExistente, onClose, onSuccess }: ModalAgendarCitaProps) {
  const [fecha, setFecha] = useState("");
  const [hora, setHora] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);

  // Inicializar fecha/hora si existe
  React.useEffect(() => {
    if (citaExistente && citaExistente.fechaHora) {
      const d = new Date(citaExistente.fechaHora);
      const tzOffset = d.getTimezoneOffset() * 60000; // offset in milliseconds
      const localISOTime = (new Date(d.getTime() - tzOffset)).toISOString().slice(0, -1);
      
      const parts = localISOTime.split('T');
      setFecha(parts[0]);
      setHora(parts[1].substring(0, 5));
    }
  }, [citaExistente]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fecha || !hora) {
      setError("Selecciona una fecha y hora");
      return;
    }
    setError("");
    setLoading(true);

    try {
      const finalDate = new Date(`${fecha}T${hora}:00`);

      let response;
      if (citaExistente?.id) {
          response = await reprogramarCita(citaExistente.id, finalDate);
      } else {
          response = await agendarCita(pacienteId, nutricionistaId, finalDate);
      }

      if (response.success) {
        onSuccess(citaExistente ? "Cita reprogramada exitosamente" : "Cita agendada exitosamente");
        onClose();
      } else {
        setError(response.error || "Ocurrió un error");
      }
    } catch (err: any) {
      setError("Error del sistema: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const confirmarEliminacion = async () => {
    if (!citaExistente?.id) return;
    setIsDeleting(true);
    try {
      const res = await eliminarCitaAction(citaExistente.id);
      if (res.success) {
        onSuccess("Cita eliminada permanentemente.");
        onClose();
      } else {
        setError("Error al eliminar: " + res.error);
      }
    } catch (err: any) {
      setError("Fallo del servidor: " + err.message);
    } finally {
      setIsDeleting(false);
      setShowConfirmDelete(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in transition-all">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-[400px] overflow-hidden border border-slate-200">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-6 text-white flex justify-between items-center">
          <div>
            <h3 className="text-xl font-black">{citaExistente ? "Reprogramar Cita" : "Agendar Nueva Cita"}</h3>
            <p className="text-blue-100 text-xs font-medium opacity-80 mt-1">Sincronizado con Google Calendar</p>
          </div>
          <button onClick={onClose} disabled={loading || isDeleting} className="text-white/70 hover:text-white bg-white/10 hover:bg-white/20 rounded-full w-8 h-8 flex items-center justify-center transition-colors">
            ✕
          </button>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 bg-red-50 text-red-600 p-3 rounded-xl border border-red-100 text-sm font-bold flex items-center gap-2">
              <span>⚠️</span> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-2">Fecha</label>
              <input 
                type="date" 
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-700 font-bold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all outline-none"
                required
              />
            </div>
            
            <div>
              <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-2">Hora</label>
              <input 
                type="time" 
                value={hora}
                onChange={(e) => setHora(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-700 font-bold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all outline-none"
                required
              />
            </div>

            <div className="pt-4 mt-2 border-t border-slate-100 flex items-center justify-between gap-3">
              {citaExistente ? (
                <button 
                  type="button" 
                  onClick={() => setShowConfirmDelete(true)}
                  disabled={loading || isDeleting}
                  className="text-red-600 hover:bg-red-50 border border-red-200 font-bold px-4 py-2.5 rounded-xl transition-colors text-sm flex items-center gap-2"
                >
                  {isDeleting ? "⏳..." : "🗑️ Eliminar"}
                </button>
              ) : (
                <div />
              )}
              
              <div className="flex items-center gap-2">
                <button type="button" onClick={onClose} disabled={loading || isDeleting} className="px-4 py-2.5 text-sm font-bold text-slate-500 hover:text-slate-700 hover:bg-slate-50 rounded-xl transition-all">Cancelar</button>
                <button 
                  type="submit" 
                  disabled={loading || isDeleting}
                  className="bg-indigo-600 text-white font-black py-2.5 px-6 rounded-xl shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/40 hover:-translate-y-0.5 transition-all text-sm uppercase tracking-wider flex items-center gap-2"
                >
                  {loading ? "⏳..." : (citaExistente ? "Guardar" : "Agendar")}
                </button>
              </div>
            </div>
          </form>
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
