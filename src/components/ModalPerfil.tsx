"use client";

import { useState } from "react";
import { cambiarMiContrasenaAction } from "@/actions/equipo.actions";
import { Usuario } from "@/types";

interface ModalPerfilProps {
  usuario: Usuario;
  onCerrar: () => void;
}

export default function ModalPerfil({ usuario, onCerrar }: ModalPerfilProps) {
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (nueva.length < 6) {
      setError("La nueva contraseña debe tener al menos 6 caracteres.");
      return;
    }
    if (nueva !== confirmar) {
      setError("Las contraseñas nuevas no coinciden.");
      return;
    }

    setLoading(true);
    const res = await cambiarMiContrasenaAction(actual, nueva);
    setLoading(false);

    if (res.success) {
      setSuccess(true);
      setTimeout(() => {
        onCerrar();
      }, 2000);
    } else {
      setError(res.error || "Ocurrió un error al cambiar la contraseña.");
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm animate-in zoom-in-95 duration-200">
        
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="text-xl font-black text-slate-800">Perfil Clínico</h3>
            <p className="text-xs font-medium text-slate-500 mt-1">{usuario.email}</p>
          </div>
          <button onClick={onCerrar} className="text-slate-400 hover:text-slate-700 font-bold text-xl leading-none">×</button>
        </div>

        {success ? (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 p-4 rounded-xl text-center">
            <div className="text-3xl mb-2">✅</div>
            <p className="font-bold text-sm">Contraseña actualizada exitosamente.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="bg-red-50 text-red-600 p-3 rounded-xl border border-red-100 text-sm font-bold">
                ⚠️ {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Contraseña Actual</label>
              <input 
                type="password" 
                required 
                value={actual} 
                onChange={e => setActual(e.target.value)} 
                className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-sm font-medium rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all"
              />
            </div>

            <div className="pt-2 border-t border-slate-100">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Nueva Contraseña</label>
              <input 
                type="password" 
                required 
                value={nueva} 
                onChange={e => setNueva(e.target.value)} 
                className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-sm font-medium rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Confirmar Nueva Contraseña</label>
              <input 
                type="password" 
                required 
                value={confirmar} 
                onChange={e => setConfirmar(e.target.value)} 
                className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-sm font-medium rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all"
              />
            </div>

            <div className="pt-4 flex gap-3">
              <button type="button" onClick={onCerrar} className="flex-1 py-3 text-sm font-bold text-slate-500 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all">Cancelar</button>
              <button type="submit" disabled={loading} className="flex-1 py-3 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md disabled:opacity-50 transition-all">
                {loading ? "⏳..." : "Cambiar"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
