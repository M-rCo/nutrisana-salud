"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import Sidebar from "../components/Sidebar";
import ReportePDF from "../components/ReportePDF";
import LoaderClinico from "../components/ui/LoaderClinico";

const DetallePaciente = dynamic(() => import("../components/DetallePaciente"), {
  loading: () => <LoaderClinico mensaje="Cargando expediente..." />
});
const ListaPacientes = dynamic(() => import("../components/ListaPacientes"), {
  loading: () => <LoaderClinico mensaje="Cargando directorio..." />
});
const Calendario = dynamic(() => import("../components/Calendario"), {
  loading: () => <LoaderClinico mensaje="Cargando agenda..." />
});
const Ensamblador = dynamic(() => import("../components/Ensamblador"), {
  loading: () => <LoaderClinico mensaje="Cargando Ensamblador de Biomasa..." />
});
const Buscador = dynamic(() => import("../components/Buscador"));
const PanelResumen = dynamic(() => import("../components/PanelResumen"));
const ModalPerfil = dynamic(() => import("../components/ModalPerfil"));
import { ItemComida, Paciente, PlantillaDieta, Usuario, Cita } from "../types";
import { pacientes_mock, plantillas_dietas } from "../data/mockData";
import { generateMagicDiet, MealOutput } from "../lib/dietEngine";
import { getCitasReales } from "../actions/citas.actions";
import { getPacienteById } from "../actions/paciente.actions";
import { supabase } from "../lib/supabase";
import { obtenerPlantillasGlobalesAction } from "../actions/dieta.actions"; // 🌟 NUEVO IMPORT

export default function PaginaPrincipal() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <LoaderClinico mensaje="Cargando entorno clínico..." />
      </div>
    }>
      <PaginaPrincipalContent />
    </Suspense>
  );
}

function PaginaPrincipalContent() {
  const [usuarioActivo, setUsuarioActivo] = useState<Usuario | null>(null);
  const [isLoadingSession, setIsLoadingSession] = useState(true);

  // 🌟 NUEVO ESTADO: Guardará las plantillas de la Base de Datos
  const [plantillasDB, setPlantillasDB] = useState<any[]>([]);

  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const vistaActual = (searchParams.get("vista") as "dietas" | "pacientes" | "agenda" | "perfil") || "dietas";

  useEffect(() => {
    const restaurarSesion = async () => {
      setIsLoadingSession(true);
      try {
        const { getSessionAction } = await import("../actions/auth");
        const session = await getSessionAction();
        if (session) {
          setUsuarioActivo(session);
        } else {
          window.location.href = "/login";
        }
      } catch (e) {
        window.location.href = "/login";
      } finally {
        setIsLoadingSession(false);
      }
    };
    restaurarSesion();
  }, []);

  // 🌟 EFECTO PARA CARGAR LAS PLANTILLAS DE SUPABASE
  useEffect(() => {
    if (vistaActual === "dietas" && usuarioActivo) {
      const cargarPlantillas = async () => {
        const result = await obtenerPlantillasGlobalesAction();
        if (result.success) {
          setPlantillasDB(result.data);
        }
      };
      cargarPlantillas();
    }
  }, [vistaActual, usuarioActivo]);

  const [desayuno, setDesayuno] = useState<ItemComida[]>([]);
  const [almuerzo, setAlmuerzo] = useState<ItemComida[]>([]);
  const [cena, setCena] = useState<ItemComida[]>([]);
  const [metaCalorica, setMetaCalorica] = useState<number>(2000);

  const [menuDelDia, setMenuDelDia] = useState<MealOutput[]>([]);
  const [plantillaSeleccionada, setPlantillaSeleccionada] = useState("");

  const cambiarVista = (nuevaVista: "dietas" | "pacientes" | "agenda" | "perfil") => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("vista", nuevaVista);
    params.delete("pacienteId");
    router.push(`${pathname}?${params.toString()}`);
  };

  const [mostrarReporte, setMostrarReporte] = useState(false);
  const pacienteActivoId = searchParams.get("pacienteId");
  const pacienteSeleccionado = pacienteActivoId ? pacientes_mock.find(p => p.id === pacienteActivoId) || null : null;

  const [pacienteHidratado, setPacienteHidratado] = useState<Paciente | null>(null);
  const [estaHidratando, setEstaHidratando] = useState(false);

  useEffect(() => {
    if (pacienteActivoId && !pacienteSeleccionado) {
      setEstaHidratando(true);
      getPacienteById(pacienteActivoId).then(res => {
        if (res?.success && res?.data) {
          setPacienteHidratado(res.data as any);
        }
        setEstaHidratando(false);
      });
    } else {
      setPacienteHidratado(pacienteSeleccionado);
      setEstaHidratando(false);
    }
  }, [pacienteActivoId, pacienteSeleccionado]);

  const pacienteFinal = pacienteSeleccionado || pacienteHidratado;

  const abrirExpediente = (paciente: Paciente) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("vista", "pacientes");
    params.set("pacienteId", paciente.id);
    router.push(`${pathname}?${params.toString()}`);
  };

  const cerrarExpediente = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("pacienteId");
    router.push(`${pathname}?${params.toString()}`);
  };

  const [citasReales, setCitasReales] = useState<Cita[]>([]);
  const [cargandoAgenda, setCargandoAgenda] = useState(false);
  const [triggerRefresh, setTriggerRefresh] = useState(0);

  const manejarAgregarItem = (nuevoItem: ItemComida, seccion: "desayuno" | "almuerzo" | "cena") => {
    if (seccion === "desayuno") setDesayuno(estadoActual => [...estadoActual, nuevoItem]);
    else if (seccion === "almuerzo") setAlmuerzo(estadoActual => [...estadoActual, nuevoItem]);
    else if (seccion === "cena") setCena(estadoActual => [...estadoActual, nuevoItem]);
  };

  const manejarEliminarItem = (id_unico: string, seccion: "desayuno" | "almuerzo" | "cena") => {
    if (seccion === "desayuno") setDesayuno(estadoActual => estadoActual.filter(item => item.id_unico !== id_unico));
    else if (seccion === "almuerzo") setAlmuerzo(estadoActual => estadoActual.filter(item => item.id_unico !== id_unico));
    else if (seccion === "cena") setCena(estadoActual => estadoActual.filter(item => item.id_unico !== id_unico));
  };

  const manejarGenerarDieta = (plantilla: PlantillaDieta, nuevaMetaCalorica: number) => {
    setDesayuno(plantilla.items_desayuno);
    setAlmuerzo(plantilla.items_almuerzo);
    setCena(plantilla.items_cena);
    setMetaCalorica(nuevaMetaCalorica);
    cambiarVista("dietas");
  };

  // 🌟 LA CIRUGÍA MAGISTRAL: Ahora lee de Supabase y llena las cajas
  const manejarGenerarDietaDashboard = () => {
    if (!plantillaSeleccionada) {
      alert("Por favor, selecciona una plantilla del menú desplegable.");
      return;
    }

    const plantillaEncontrada = plantillasDB.find(p => p.id === plantillaSeleccionada);

    if (!plantillaEncontrada) {
      alert("Error: No se encontró la estructura de esta plantilla en la Base de Datos.");
      return;
    }

    const estructuraJSON = typeof plantillaEncontrada.estructuraJSON === 'string'
      ? JSON.parse(plantillaEncontrada.estructuraJSON)
      : plantillaEncontrada.estructuraJSON;

    const comidasDelDia1 = estructuraJSON["Día 1"] || [];

    let itemsDesayunoTemp: ItemComida[] = [];
    let itemsAlmuerzoTemp: ItemComida[] = [];
    let itemsCenaTemp: ItemComida[] = [];

    const formatearAlimento = (alimDb: any, index: number): ItemComida => ({
      id_unico: `cargado-${Date.now()}-${index}-${Math.random()}`,
      tipo: 'alimento',
      item: {
        id: `alim-${index}`,
        nombre: alimDb.nombre,
        kcal_100g: 0,
        proteina_100g: 0, carbo_100g: 0, grasa_100g: 0, tags: []
      },
      cantidad_gramos: typeof alimDb.cantidad === 'number' ? alimDb.cantidad : 100,
      medida_seleccionada: { unidad: alimDb.unidad, factor_multiplicador: 1 }
    } as any);

    comidasDelDia1.forEach((comida: any) => {
      const alimentosFormateados = (comida.alimentos || []).map((a: any, i: number) => formatearAlimento(a, i));
      const tituloLower = comida.titulo.toLowerCase();

      if (tituloLower.includes("desayuno")) {
        itemsDesayunoTemp = [...itemsDesayunoTemp, ...alimentosFormateados];
      } else if (tituloLower.includes("almuerzo")) {
        itemsAlmuerzoTemp = [...itemsAlmuerzoTemp, ...alimentosFormateados];
      } else if (tituloLower.includes("cena")) {
        itemsCenaTemp = [...itemsCenaTemp, ...alimentosFormateados];
      }
    });

    setDesayuno(itemsDesayunoTemp);
    setAlmuerzo(itemsAlmuerzoTemp);
    setCena(itemsCenaTemp);
    setMenuDelDia([]);
    setMetaCalorica(plantillaEncontrada.objetivoCalorico || 2000);
  };

  useEffect(() => {
    if (vistaActual === "agenda") {
      const traerCitas = async () => {
        setCargandoAgenda(true);
        try {
          const data = await getCitasReales();
          if (data) setCitasReales(data);
        } catch (error) {
          console.error(error);
        }
        setCargandoAgenda(false);
      };
      traerCitas();
    }
  }, [vistaActual, triggerRefresh]);

  if (isLoadingSession) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <LoaderClinico mensaje="Verificando sesión segura..." />
      </div>
    );
  }

  if (!usuarioActivo) return null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 p-2 lg:p-4 font-sans flex flex-col print:bg-white print:p-0">
      <header className="border-b border-slate-100 bg-white/80 backdrop-blur-md sticky top-0 z-50 p-3 mb-4 flex py-3 px-6 justify-between items-center print:hidden rounded-xl shadow-sm">
        <div className="flex items-center">
          <img
            src="https://i.imgur.com/uAjsi6E.png"
            alt="Nutrisana Logo"
            className="h-8 md:h-10 w-auto object-contain"
          />
        </div>

        <div className="flex-1"></div>

        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-bold text-slate-700">{usuarioActivo.nombre}</p>
            <p className={`text-[10px] font-black tracking-widest uppercase ${usuarioActivo.rol === 'ADMIN' ? 'text-purple-500' : 'text-emerald-500'}`}>
              Rol: {usuarioActivo.rol}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                const params = new URLSearchParams(searchParams.toString());
                params.set("vista", "perfil");
                router.push(`${pathname}?${params.toString()}`);
              }}
              className="bg-slate-100 hover:bg-slate-200 text-slate-600 px-4 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2"
            >
              <span>⚙️</span> Perfil
            </button>
            {usuarioActivo.rol === 'ADMIN' && (
              <button
                onClick={() => window.location.href = "/dashboard/equipo"}
                className="bg-purple-100 hover:bg-purple-200 text-purple-700 px-4 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2"
              >
                <span>👥</span> Equipo
              </button>
            )}
            <button
              onClick={async () => {
                const { logoutAction } = await import("../actions/auth");
                await logoutAction();
              }}
              className="bg-red-50 hover:bg-red-100 text-red-600 px-4 py-2 rounded-xl text-xs font-bold transition-colors ml-2"
            >
              Salir
            </button>
          </div>
        </div>
      </header>

      {mostrarReporte && (
        <ReportePDF
          paciente={pacienteSeleccionado}
          usuarioActivo={usuarioActivo}
          desayuno={desayuno}
          almuerzo={almuerzo}
          cena={cena}
          objetivoCalorico={metaCalorica}
          onClose={() => setMostrarReporte(false)}
        />
      )}

      {vistaActual === "perfil" && (
        <ModalPerfil
          usuario={usuarioActivo}
          onCerrar={() => {
            const params = new URLSearchParams(searchParams.toString());
            params.set("vista", "dietas");
            router.push(`${pathname}?${params.toString()}`);
          }}
        />
      )}

      <div className="w-full flex-1 flex flex-col lg:flex-row gap-4 relative print:block print:max-w-none print:m-0">

        <div className="shrink-0 print:hidden">
          <Sidebar vistaActual={vistaActual} onCambiarVista={cambiarVista} />
        </div>

        <main className="flex-1 min-w-0 grid grid-cols-12 gap-4 relative print:block overflow-y-auto p-2 md:p-4 lg:py-6 lg:px-4 bg-slate-50/50 transition-all duration-300 ease-in-out">

          {vistaActual === "dietas" && (
            <div className="col-span-12 grid grid-cols-12 gap-4 animate-in fade-in zoom-in-95 duration-500">
              <div className="col-span-12 lg:col-span-3 h-[400px] lg:h-full pb-4 print:hidden">
                <Buscador onAgregarItem={manejarAgregarItem} />
              </div>
              <div className="col-span-12 lg:col-span-5 h-[600px] lg:h-full pb-4 print:hidden">
                <Ensamblador
                  desayuno={desayuno}
                  almuerzo={almuerzo}
                  cena={cena}
                  onEliminarItem={manejarEliminarItem}
                  menuDelDia={menuDelDia}
                  plantillaSeleccionada={plantillaSeleccionada}
                  onSetPlantilla={setPlantillaSeleccionada}
                  onGenerar={manejarGenerarDietaDashboard}
                  plantillasDB={plantillasDB} // 🌟 PASAMOS LA DATA AL HIJO
                />
              </div>
              <div className="col-span-12 lg:col-span-4 h-full pb-4 print:hidden">
                <PanelResumen desayuno={desayuno} almuerzo={almuerzo} cena={cena} objetivoCalorico={metaCalorica} menuDelDia={menuDelDia} />
              </div>
            </div>
          )}

          {vistaActual === "pacientes" && (() => {
            const isDetailActive = Boolean(pacienteActivoId);
            if (isDetailActive) {
              if (estaHidratando || !pacienteFinal) {
                return (
                  <div key="cargando-detalle" className="col-span-12 h-full pb-4 flex items-center justify-center">
                    <LoaderClinico mensaje="Recuperando expediente clínico..." />
                  </div>
                );
              }
              return (
                <div key={`detalle-${pacienteActivoId}`} className="col-span-12 h-full pb-4 animate-in slide-in-from-right-4 fade-in duration-500">
                  <DetallePaciente paciente={pacienteFinal!} onVolver={cerrarExpediente} onGenerarDieta={manejarGenerarDieta} plantillas={plantillas_dietas} />
                </div>
              );
            }
            return (
              <div key="directorio-pacientes" className="col-span-12 h-full pb-4 animate-in slide-in-from-left-4 fade-in duration-500">
                <ListaPacientes pacientes={pacientes_mock} usuarioActivo={usuarioActivo} onSeleccionarPaciente={abrirExpediente} />
              </div>
            );
          })()}

          {vistaActual === "agenda" && (
            <div className="col-span-12 h-full pb-4 animate-in fade-in zoom-in-95 duration-500">
              {cargandoAgenda ? <LoaderClinico mensaje="Cargando agenda real..." /> : <Calendario key={`cal-${triggerRefresh}`} citas={citasReales} usuarioActivo={usuarioActivo} onCitasActualizadas={() => setTriggerRefresh(prev => prev + 1)} />}
            </div>
          )}

        </main>
      </div>
    </div>
  );
}
