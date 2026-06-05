"use client";

import { useState, useEffect } from "react";
import { generarRutinaIA } from "../../actions/prescripcion.actions"; 
import { obtenerPacientesSelect, obtenerPlantillasSelect } from "@/actions/datos.actions";
import type { EjercicioAsignadoIA } from "@/types"; 

export default function PrescripcionPage() {
  const [pacientesDb, setPacientesDb] = useState<{ id: string; nombreCompleto: string }[]>([]);
  const [plantillasDb, setPlantillasDb] = useState<{ id: string; nombrePlantilla: string }[]>([]);
  
  const [pacienteId, setPacienteId] = useState("");
  const [plantillaId, setPlantillaId] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [rutina, setRutina] = useState<EjercicioAsignadoIA[] | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    async function cargarDatosDb() {
      const resPacientes = await obtenerPacientesSelect();
      const resPlantillas = await obtenerPlantillasSelect();
      
      if (resPacientes?.success && Array.isArray(resPacientes.data)) {
        setPacientesDb(resPacientes.data);
      } else if (Array.isArray(resPacientes)) {
        setPacientesDb(resPacientes);
      }

      if (resPlantillas?.success && Array.isArray(resPlantillas.data)) {
        setPlantillasDb(resPlantillas.data);
      } else if (Array.isArray(resPlantillas)) {
        setPlantillasDb(resPlantillas);
      }
    }
    cargarDatosDb();
  }, []);

  const handleGenerarRutina = async () => {
    if (!pacienteId || !plantillaId) return;
    setIsLoading(true);
    setRutina(null);
    setErrorMsg("");
    try {
      const resultado = await generarRutinaIA(pacienteId, plantillaId);
      setRutina(resultado);
    } catch (error) {
      console.error("Error al generar la rutina:", error);
      setErrorMsg("Hubo un error al generar la prescripción. Revisa la consola.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 p-8">
      <div className="max-w-6xl mx-auto">
        <header className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800">Módulo de Prescripción de Ejercicios</h1>
          <p className="text-slate-500 mt-2">Supervisión clínica asistida por Inteligencia Artificial</p>
        </header>

        {errorMsg && (
          <div className="mb-6 bg-red-50 text-red-600 border border-red-200 p-4 rounded-xl text-sm font-bold animate-in fade-in zoom-in-95 duration-200">
            ⚠️ {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="col-span-1 lg:col-span-4 space-y-6 bg-white p-6 rounded-2xl shadow-sm border border-slate-200 h-fit">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Seleccionar Paciente</label>
                <select className="w-full border border-slate-300 rounded-lg p-2.5 outline-none text-slate-700" value={pacienteId} onChange={(e) => setPacienteId(e.target.value)}>
                  <option value="">-- Selecciona un paciente --</option>
                  {pacientesDb.map((p) => (<option key={p.id} value={p.id}>{p.nombreCompleto}</option>))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Plantilla Base</label>
                <select className="w-full border border-slate-300 rounded-lg p-2.5 outline-none text-slate-700" value={plantillaId} onChange={(e) => setPlantillaId(e.target.value)}>
                  <option value="">-- Selecciona una plantilla --</option>
                  {plantillasDb.map((pl) => (<option key={pl.id} value={pl.id}>{pl.nombrePlantilla}</option>))}
                </select>
              </div>
            </div>
            <button onClick={handleGenerarRutina} disabled={isLoading || !pacienteId || !plantillaId} className={`w-full py-3.5 px-4 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all ${isLoading || !pacienteId || !plantillaId ? "bg-slate-200 text-slate-400 cursor-not-allowed" : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-md hover:shadow-lg"}`}>
              ✨ Generar Rutina Segura con IA
            </button>
          </div>

          <div className="col-span-1 lg:col-span-8">
            {isLoading && (
              <div className="flex flex-col items-center justify-center h-64 bg-white rounded-2xl shadow-sm border border-slate-200 space-y-4">
                <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
                <p className="text-slate-600 font-medium animate-pulse">El Fisioterapeuta IA está analizando las lesiones del paciente...</p>
              </div>
            )}
            {!isLoading && !rutina && (
              <div className="flex flex-col items-center justify-center h-64 border-2 border-dashed border-slate-300 rounded-2xl bg-slate-50">
                <p className="text-slate-500 text-center px-4">Selecciona un paciente y una plantilla para generar una prescripción adaptada e inofensiva.</p>
              </div>
            )}
            {!isLoading && rutina && (
              <div className="space-y-4">
                <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                  <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-sm">Revisión Clínica Completada</span>
                </h2>
                {rutina.map((ejercicio, index) => (
                  <div key={ejercicio.ejercicioId || index} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start">
                      <h3 className="text-lg font-bold text-slate-800">{ejercicio.nombre}</h3>
                      <div className="bg-slate-100 px-4 py-1.5 rounded-lg border border-slate-200">
                        <span className="text-slate-700 font-mono font-semibold">{ejercicio.series} x {ejercicio.reps}</span>
                      </div>
                    </div>
                    {ejercicio.notasFisioterapeuta && (
                      <div className="mt-4 p-4 bg-amber-50 border-l-4 border-amber-400 rounded-r-xl">
                        <div className="flex items-center gap-2 mb-1.5">
                          <span className="text-amber-600 text-lg">⚠️</span>
                          <span className="font-semibold text-amber-800 text-sm">Criterio Clínico IA</span>
                        </div>
                        <p className="text-sm text-amber-900 leading-relaxed">{ejercicio.notasFisioterapeuta}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
