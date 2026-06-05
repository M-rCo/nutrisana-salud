"use client";

/**
 * src/app/login/page.tsx — Página de Acceso Clínico
 *
 * Cliente Component que renderiza el formulario de login.
 * Captura errores suavemente sin romper la app.
 */

import { useState } from "react";
import { loginAction } from "@/actions/auth";

export default function LoginPage() {
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    try {
      const timeoutPromise = new Promise<any>((_, reject) => {
        setTimeout(() => reject(new Error("TIMEOUT_ERROR")), 10000);
      });

      const res = await Promise.race([
        loginAction(formData),
        timeoutPromise
      ]);

      if (res && res.success === false) {
        setErrorMsg(res.error || "Error de inicio de sesión.");
      }
    } catch (err: any) {
      console.error(err);
      if (err.message === "TIMEOUT_ERROR") {
        setErrorMsg("Error de conexión con el servidor. Por favor, intente nuevamente.");
      } else if (err.message !== "NEXT_REDIRECT") {
        setErrorMsg("Fallo de conexión con el servidor.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-slate-50 to-teal-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">

        {/* Encabezado */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-600 rounded-2xl shadow-lg mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z" />
            </svg>
          </div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">
            Nutrisana Salud
          </h1>
          <p className="text-slate-400 text-sm font-medium mt-1">
            Panel Clínico · Acceso Autorizado
          </p>
        </div>

        {/* Tarjeta de Login */}
        <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-8">
          <h2 className="text-lg font-bold text-slate-700 mb-6">
            Iniciar sesión
          </h2>

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">

            {/* Campo de Email */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="email" className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                Correo Electrónico
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="clinica@nutrisana.com"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 font-medium placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all"
              />
            </div>

            {/* Campo de Contraseña */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="contrasena" className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                Contraseña
              </label>
              <input
                id="contrasena"
                name="contrasena"
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 font-medium placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all"
              />
            </div>

            {/* Selector de Rol */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="rol" className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                Rol de Acceso
              </label>
              <select
                id="rol"
                name="rol"
                required
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all appearance-none cursor-pointer"
              >
                <option value="NUTRICIONISTA">Nutricionista</option>
                <option value="ADMIN">Administrador</option>
              </select>
            </div>

            {/* Recuadro de Error Suave */}
            {errorMsg && (
              <div className="bg-red-50 text-red-600 border border-red-200 p-3 rounded-xl text-sm font-bold text-center animate-in fade-in zoom-in-95 duration-200">
                ⚠️ {errorMsg}
              </div>
            )}

            {/* Botón de Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 px-6 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-70 disabled:active:scale-100 text-white font-bold text-sm rounded-xl shadow-md shadow-emerald-600/20 transition-all duration-200 flex items-center justify-center gap-2"
            >
              {loading ? (
                <span>⏳ Validando...</span>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 10.5V6.75a4.5 4.5 0 1 1 9 0v3.75M3.75 21.75h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H3.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
                  </svg>
                  Ingresar al Panel
                </>
              )}
            </button>
          </form>

          {/* Badge de seguridad */}
          <div className="flex items-center justify-center gap-2 mt-6 text-slate-300">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
            <span className="text-[10px] font-semibold tracking-widest uppercase">
              Sesión cifrada con JWT · HS256
            </span>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-slate-300 text-xs mt-6">
          Acceso restringido a personal autorizado de Nutrisana Salud
        </p>
      </div>
    </div>
  );
}
