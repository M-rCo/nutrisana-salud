import { useState } from "react";
import { crearUsuarioAction, editarUsuarioAction } from "@/actions/equipo.actions";

export default function ModalUsuario({ usuario, onCerrar }: { usuario?: any; onCerrar: () => void }) {
  const isEditing = !!usuario;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    nombre: usuario?.nombre || "",
    email: usuario?.email || "",
    rol: usuario?.rol || "NUTRICIONISTA",
    contrasena: "", // Solo se usa al crear
    isActive: usuario?.isActive ?? true
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (isEditing) {
      const res = await editarUsuarioAction(usuario.id, {
        nombre: form.nombre,
        email: form.email,
        rol: form.rol as "ADMIN" | "NUTRICIONISTA",
        isActive: form.isActive
      });
      if (res.success) onCerrar();
      else setError(res.error || "Ocurrió un error");
    } else {
      if (!form.contrasena) {
        setError("Debes ingresar una contraseña temporal para el nuevo usuario.");
        setLoading(false);
        return;
      }
      const res = await crearUsuarioAction({
        nombre: form.nombre,
        email: form.email,
        rol: form.rol as "ADMIN" | "NUTRICIONISTA",
        contrasena: form.contrasena
      });
      if (res.success) onCerrar();
      else setError(res.error || "Ocurrió un error");
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md animate-in zoom-in-95 duration-200">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="text-xl font-black text-slate-800">{isEditing ? "Editar Usuario" : "Nuevo Usuario"}</h3>
            <p className="text-xs font-medium text-slate-500 mt-1">Configura los accesos al panel clínico.</p>
          </div>
          <button onClick={onCerrar} className="text-slate-400 hover:text-slate-700 font-bold text-xl leading-none">×</button>
        </div>

        {error && (
          <div className="mb-4 bg-red-50 text-red-600 p-3 rounded-xl border border-red-100 text-sm font-bold">
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Nombre Completo</label>
            <input 
              type="text" 
              required 
              value={form.nombre} 
              onChange={e => setForm({...form, nombre: e.target.value})} 
              className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-sm font-medium rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Correo Electrónico</label>
            <input 
              type="email" 
              required 
              value={form.email} 
              onChange={e => setForm({...form, email: e.target.value})} 
              className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-sm font-medium rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Rol de Acceso</label>
            <select 
              value={form.rol} 
              onChange={e => setForm({...form, rol: e.target.value})} 
              className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-sm font-medium rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all"
            >
              <option value="NUTRICIONISTA">Nutricionista</option>
              <option value="ADMIN">Administrador (Acceso Total)</option>
            </select>
          </div>

          {!isEditing && (
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Contraseña Temporal</label>
              <input 
                type="text" 
                required 
                value={form.contrasena} 
                onChange={e => setForm({...form, contrasena: e.target.value})} 
                placeholder="Ej. Nutrisana2026!"
                className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-sm font-medium rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all"
              />
            </div>
          )}

          {isEditing && (
             <div>
               <label className="flex items-center gap-2 cursor-pointer">
                 <input type="checkbox" checked={form.isActive} onChange={e => setForm({...form, isActive: e.target.checked})} className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500" />
                 <span className="text-sm font-bold text-slate-700">Cuenta Activa</span>
               </label>
             </div>
          )}

          <div className="pt-4 border-t border-slate-100 flex gap-3">
            <button type="button" onClick={onCerrar} className="flex-1 py-3 text-sm font-bold text-slate-500 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all">Cancelar</button>
            <button type="submit" disabled={loading} className="flex-1 py-3 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md disabled:opacity-50 transition-all">
              {loading ? "Guardando..." : "Guardar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
