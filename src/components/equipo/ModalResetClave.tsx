import { useState } from "react";
import { resetearContrasenaAction } from "@/actions/equipo.actions";

export default function ModalResetClave({ usuario, onCerrar }: { usuario: any; onCerrar: () => void }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [nuevaClave, setNuevaClave] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nuevaClave.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres.");
      return;
    }
    setLoading(true);
    setError("");

    const res = await resetearContrasenaAction(usuario.id, nuevaClave);
    setLoading(false);

    if (res.success) {
      setSuccess(true);
      setTimeout(() => {
        onCerrar();
      }, 2000);
    } else {
      setError(res.error || "Ocurrió un error al resetear la contraseña.");
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm animate-in zoom-in-95 duration-200">
        
        <div className="mx-auto w-16 h-16 bg-orange-50 rounded-full flex items-center justify-center mb-4">
          <span className="text-3xl text-orange-500">🔑</span>
        </div>
        
        <div className="text-center mb-6">
          <h3 className="text-lg font-black text-slate-800">Resetear Contraseña</h3>
          <p className="text-sm font-medium text-slate-500 mt-1">Asigna una nueva clave para <strong className="text-slate-700">{usuario.nombre}</strong></p>
        </div>

        {error && (
          <div className="mb-4 bg-red-50 text-red-600 p-3 rounded-xl border border-red-100 text-sm font-bold animate-in fade-in zoom-in-95 duration-200">
            ⚠️ {error}
          </div>
        )}

        {success ? (
          <div className="mb-4 bg-emerald-50 text-emerald-700 p-4 rounded-xl border border-emerald-200 text-center animate-in fade-in zoom-in-95 duration-200">
            <div className="text-3xl mb-2">✅</div>
            <p className="font-bold text-sm">Contraseña reseteada exitosamente.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Nueva Contraseña Temporal</label>
              <input 
                type="text" 
                required 
                value={nuevaClave} 
                onChange={e => setNuevaClave(e.target.value)} 
                placeholder="Ej. Nutrisana2026!"
                className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-sm font-medium rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 transition-all"
              />
            </div>

            <div className="pt-2 flex gap-3">
              <button type="button" onClick={onCerrar} className="flex-1 py-3 text-sm font-bold text-slate-500 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all">Cancelar</button>
              <button type="submit" disabled={loading} className="flex-1 py-3 text-sm font-bold text-white bg-orange-600 hover:bg-orange-700 rounded-xl shadow-md shadow-orange-600/20 disabled:opacity-50 transition-all">
                {loading ? "⏳..." : "Confirmar"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
