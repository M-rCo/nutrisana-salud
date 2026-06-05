"use client";

interface SidebarProps {
  vistaActual: "dietas" | "pacientes" | "agenda" | "perfil";
  onCambiarVista: (nuevaVista: "dietas" | "pacientes" | "agenda" | "perfil") => void;
}

export default function Sidebar({ vistaActual, onCambiarVista }: SidebarProps) {
  return (
    <nav className="bg-white border-r border-gray-100 h-full flex flex-col overflow-hidden print:hidden text-sm w-full lg:w-20 shadow-[0_2px_15px_rgb(0,0,0,0.02)] rounded-2xl">

      <div className="py-6 flex flex-col flex-1 items-center w-full">
        <div className="space-y-3 px-3 w-full mt-2">

          <button
            onClick={() => onCambiarVista("dietas")}
            title="Biblioteca Nutricional"
            className={`w-full flex flex-col items-center justify-center gap-1 py-3 transition-all ${vistaActual === "dietas"
                ? "bg-slate-100 text-emerald-600 rounded-2xl font-bold" // <-- Sin sombra en el fondo
                : "text-slate-500 hover:bg-slate-50 hover:text-slate-800 rounded-2xl font-medium"
              }`}
          >
            <div className={`flex items-center justify-center w-8 h-8 rounded-lg transition-all ${vistaActual === "dietas" ? "bg-white shadow-sm scale-110" : "bg-transparent" // <-- La sombra solo está aquí
              }`}>
              <span className="text-xl leading-none">📚</span>
            </div>
            <span className="text-[11px] mt-1">Biblioteca</span>
          </button>

          <button
            onClick={() => onCambiarVista("agenda")}
            title="Agenda Médica"
            className={`w-full flex flex-col items-center justify-center gap-1 py-3 transition-all ${vistaActual === "agenda"
                ? "bg-slate-100 text-emerald-600 rounded-2xl font-bold"
                : "text-slate-500 hover:bg-slate-50 hover:text-slate-800 rounded-2xl font-medium"
              }`}
          >
            <div className={`flex items-center justify-center w-8 h-8 rounded-lg transition-all ${vistaActual === "agenda" ? "bg-white shadow-sm scale-110" : "bg-transparent"
              }`}>
              <span className="text-xl leading-none">📅</span>
            </div>
            <span className="text-[11px] mt-1">Agenda</span>
          </button>

          <button
            onClick={() => onCambiarVista("pacientes")}
            title="Directorio de Pacientes"
            className={`w-full flex flex-col items-center justify-center gap-1 py-3 transition-all ${vistaActual === "pacientes"
                ? "bg-slate-100 text-emerald-600 rounded-2xl font-bold"
                : "text-slate-500 hover:bg-slate-50 hover:text-slate-800 rounded-2xl font-medium"
              }`}
          >
            <div className={`flex items-center justify-center w-8 h-8 rounded-lg transition-all ${vistaActual === "pacientes" ? "bg-white shadow-sm scale-110" : "bg-transparent"
              }`}>
              <span className="text-xl leading-none">🧑‍⚕️</span>
            </div>
            <span className="text-[11px] mt-1">Pacientes</span>
          </button>

        </div>
      </div>
    </nav>
  );
}
