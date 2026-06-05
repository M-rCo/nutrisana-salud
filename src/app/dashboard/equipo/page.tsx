import { obtenerEquipoAction } from "@/actions/equipo.actions";
import { getSessionAction } from "@/actions/auth";
import { redirect } from "next/navigation";
import GestionEquipoClient from "@/components/equipo/GestionEquipoClient";
import Link from "next/link";

export const metadata = {
  title: "Gestión de Equipo · Nutrisana",
  description: "Administración de usuarios y roles del sistema.",
};

export default async function EquipoPage() {
  const session = await getSessionAction();
  
  if (!session || session.rol !== "ADMIN") {
    redirect("/"); // Proteger ruta en el servidor
  }

  const res = await obtenerEquipoAction();
  const usuarios = res.success ? res.data : [];

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <Link 
            href="/" 
            className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-emerald-600 transition-colors"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Volver al Panel Clínico
          </Link>
        </div>

        <div className="mb-8">
          <h1 className="text-3xl font-black text-slate-800 tracking-tight">Gestión de Equipo</h1>
          <p className="text-slate-500 font-medium mt-1">
            Administra los accesos, roles y contraseñas de las nutricionistas de la clínica.
          </p>
        </div>

        {/* El componente cliente maneja los estados de los modales y el renderizado interactivo */}
        <GestionEquipoClient usuariosIniciales={usuarios || []} />
      </div>
    </main>
  );
}
