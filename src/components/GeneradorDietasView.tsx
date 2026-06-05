"use client";

import React, { useState, useMemo, useRef } from 'react';
import { Copyright, Copy, Clock, Plus, Search, RefreshCw, Trash2, Flame, Sparkles, AlertCircle, TrendingUp, Info } from 'lucide-react';
import { generateMagicDiet, MealOutput, calculateMealMacros } from '../lib/dietEngine';
import { generarDietaConIAAction, guardarPlanNutricionalAction, obtenerPlanActivoAction } from '../actions/dieta.actions';
import { obtenerPlantillasSelect } from '../actions/datos.actions';
import MealCard from './MealCard';
import SwapModal from './SwapModal';
import AddCustomFoodModal from './AddCustomFoodModal';
import ReporteNutricionalPDF from './ReporteNutricionalPDF';

const DAYS = ['LUN', 'MAR', 'MIE', 'JUE', 'VIE', 'SAB', 'DOM'];

import { Paciente } from '../types';

// --- COMPONENTE PRINCIPAL ---
interface GeneradorDietasViewProps {
  paciente: Paciente;
}

const diasSemana = ['Día 1', 'Día 2', 'Día 3', 'Día 4', 'Día 5', 'Día 6', 'Día 7'];

const GeneradorDietasView: React.FC<GeneradorDietasViewProps> = ({ paciente }) => {
  const [diaActivo, setDiaActivo] = useState('Día 1');
  const [plantillaSeleccionada, setPlantillaSeleccionada] = useState('');
  const [plantillasDB, setPlantillasDB] = useState<{ id: string, nombrePlantilla: string }[]>([]);
  const [dietaSemanal, setDietaSemanal] = useState<Record<string, MealOutput[] | null>>({
    'Día 1': null, 'Día 2': null, 'Día 3': null, 'Día 4': null, 'Día 5': null, 'Día 6': null, 'Día 7': null
  });

  // Fetch de Plantillas desde la BD
  React.useEffect(() => {
    async function loadPlantillas() {
      const res = await obtenerPlantillasSelect();
      if (res?.success && Array.isArray(res.data)) {
        setPlantillasDB(res.data);
      } else if (Array.isArray(res)) {
        setPlantillasDB(res);
      }
    }
    loadPlantillas();
  }, []);

  // --- HIDRATACIÓN DEL ESTADO INICIAL ---
  const [isLoadingPlan, setIsLoadingPlan] = useState(true);

  React.useEffect(() => {
    async function hydratePlan() {
      if (!paciente?.id) return;
      setIsLoadingPlan(true);
      try {
        const planGuardado = await obtenerPlanActivoAction(paciente.id);
        if (planGuardado && planGuardado.dias && planGuardado.dias.length > 0) {
          const hydratedDieta: Record<string, MealOutput[] | null> = {
            'Día 1': null, 'Día 2': null, 'Día 3': null, 'Día 4': null, 'Día 5': null, 'Día 6': null, 'Día 7': null
          };

          planGuardado.dias.forEach((dia: any) => {
            if (dia.nombreDia && dia.comidas) {
              hydratedDieta[dia.nombreDia] = dia.comidas.map((comida: any) => ({
                titulo: comida.titulo,
                hora: comida.hora,
                preparacion: comida.preparacion || null,
                macros: {
                  calorias: comida.kcalTotales,
                  prot: comida.proteinaGramos,
                  carb: comida.carboGramos,
                  gras: comida.grasaGramos
                },
                alimentos: comida.alimentos.map((alim: any) => ({
                  nombre: alim.nombre,
                  cantidad: alim.cantidad,
                  unidad: alim.unidad
                }))
              }));
            }
          });

          if (planGuardado.enfoqueDeportivo) (hydratedDieta as any).enfoque_deportivo = planGuardado.enfoqueDeportivo;
          if (planGuardado.ejerciciosPermitidos) (hydratedDieta as any).ejercicios_permitidos = planGuardado.ejerciciosPermitidos;
          if (planGuardado.ejerciciosProhibidos) (hydratedDieta as any).ejercicios_prohibidos = planGuardado.ejerciciosProhibidos;
          if (planGuardado.recomendacionesCocina) (hydratedDieta as any).recomendaciones_cocina = planGuardado.recomendacionesCocina;
          if (planGuardado.despedidaMotivacional) (hydratedDieta as any).despedida_motivacional = planGuardado.despedidaMotivacional;

          setDietaSemanal(hydratedDieta);
          if (planGuardado.objetivoCalorico) {
            setOverrideKcal(planGuardado.objetivoCalorico.toString());
          }
        }
      } catch (error) {
        console.error("Error al hidratar el plan:", error);
      } finally {
        setIsLoadingPlan(false);
      }
    }

    hydratePlan();
  }, [paciente?.id]);

  // --- ESTADO DE MODALES ---
  const [showSwapModal, setShowSwapModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [activeMealIdx, setActiveMealIdx] = useState<number | null>(null);
  const [activeFoodIdx, setActiveFoodIdx] = useState<number | null>(null);
  const [showPDF, setShowPDF] = useState(false);

  // Estados Híbridos IA
  const [isLoadingIA, setIsLoadingIA] = useState(false);
  const [errorIA, setErrorIA] = useState<string | null>(null);
  const isGeneratingRef = useRef(false);

  const [overrideKcal, setOverrideKcal] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  const menuActual = dietaSemanal[diaActivo];

  const totalGeneratedKcal = useMemo(() => {
    return menuActual ? menuActual.reduce((acc, m) => acc + (Number(m?.macros?.calorias) || 0), 0) : 0;
  }, [menuActual]);

  const totalMacros = useMemo(() => {
    if (!menuActual) return { prot: 0, carb: 0, gras: 0 };
    return menuActual.reduce((acc, m) => ({
      prot: acc.prot + (Number(m?.macros?.prot) || 0),
      carb: acc.carb + (Number(m?.macros?.carb) || 0),
      gras: acc.gras + (Number(m?.macros?.gras) || 0)
    }), { prot: 0, carb: 0, gras: 0 });
  }, [menuActual]);

  const citasCompletadas = paciente?.citas?.filter(c => c.estado !== "PROGRAMADA") || [];
  const evolucionReciente = citasCompletadas.length > 0 ? citasCompletadas[0].evolucion : null;
  const anamnesis = paciente?.anamnesis;

  let edadCalc = 30;
  if (paciente?.fechaNacimiento) {
    const hoy = new Date();
    const fn = new Date(paciente.fechaNacimiento);
    edadCalc = hoy.getFullYear() - fn.getFullYear();
    const m = hoy.getMonth() - fn.getMonth();
    if (m < 0 || (m === 0 && hoy.getDate() < fn.getDate())) {
      edadCalc--;
    }
  }

  const pesoReal = evolucionReciente?.pesoKg || 0;
  const tallaReal = paciente?.tallaCm || 0;
  const sexo = paciente?.sexo || "Masculino";

  const tallaEnMetros = tallaReal > 3 ? tallaReal / 100 : tallaReal;
  const imc = pesoReal > 0 && tallaEnMetros > 0 ? pesoReal / Math.pow(tallaEnMetros, 2) : 0;

  let tmbMotor = 0;
  const esMasculino = sexo === "Masculino" || sexo === "Hombre";

  if (imc >= 25) {
    tmbMotor = esMasculino
      ? (10 * pesoReal) + (6.25 * (tallaEnMetros * 100)) - (5 * edadCalc) + 5
      : (10 * pesoReal) + (6.25 * (tallaEnMetros * 100)) - (5 * edadCalc) - 161;
  } else {
    if (esMasculino) {
      if (edadCalc >= 18 && edadCalc <= 30) tmbMotor = (15.3 * pesoReal) + 679;
      else if (edadCalc > 30 && edadCalc <= 60) tmbMotor = (11.6 * pesoReal) + 879;
      else tmbMotor = (13.5 * pesoReal) + 487;
    } else {
      if (edadCalc >= 18 && edadCalc <= 30) tmbMotor = (14.7 * pesoReal) + 496;
      else if (edadCalc > 30 && edadCalc <= 60) tmbMotor = (8.7 * pesoReal) + 829;
      else tmbMotor = (10.5 * pesoReal) + 596;
    }
  }

  const tmb = evolucionReciente?.tmbCalculada || tmbMotor;
  const actividad = anamnesis?.nivelActividad;
  const objetivo = anamnesis?.objetivo || "Pérdida de Peso";

  const factores: Record<string, number> = {
    "Sedentaria": 1.2, "Sedentario": 1.2,
    "Ligera": 1.375, "Ligero": 1.375,
    "Moderada": 1.55, "Moderado": 1.55,
    "Intensa": 1.725, "Intenso": 1.725,
    "Ligera (1-2 días)": 1.375,
    "Moderada (3-4 días)": 1.55,
    "Intensa (5+ días)": 1.725,
  };
  const factorActividad = factores[actividad || "Sedentario"] || 1.2;

  const getCalculado = Math.round(tmb * factorActividad);
  let targetCaloriesAuto = getCalculado;

  if (objetivo === "Pérdida de Peso") {
    targetCaloriesAuto = Math.max(1200, getCalculado - 300);
  } else if (objetivo === "Mantenimiento") {
    targetCaloriesAuto = getCalculado;
  } else if (objetivo === "Hipertrofia") {
    targetCaloriesAuto = getCalculado + 300;
  }

  const targetCalories = overrideKcal ? parseInt(overrideKcal) : targetCaloriesAuto;

  const faltantes: string[] = [];
  if (!tallaReal || tallaReal <= 0) faltantes.push("Talla en cm (Registrar en Datos del Paciente)");
  if (!pesoReal || pesoReal <= 0) faltantes.push("Peso en Kg (Registrar en Último Control Clínico)");
  if (!actividad) faltantes.push("Nivel de Actividad (Registrar en la pestaña Anamnesis)");

  if (faltantes.length > 0 || !targetCalories || isNaN(targetCalories)) {
    return (
      <div className="flex flex-col items-center justify-center p-20 bg-slate-50 border border-slate-100 rounded-[3rem]">
        <AlertCircle className="w-12 h-12 text-amber-400 mb-4" />
        <h3 className="text-slate-700 font-black text-lg mb-2">Faltan datos clínicos</h3>
        <p className="text-slate-500 text-sm text-center max-w-md mb-4">
          Para calcular el GET y generar la dieta, necesitas registrar:
        </p>
        <ul className="text-sm font-bold text-slate-600 bg-white p-4 rounded-xl shadow-sm border border-slate-100 space-y-2">
          {faltantes.length > 0 ? faltantes.map((f, i) => (
            <li key={i} className="flex items-center gap-2">
              <span className="text-amber-500">⚠️</span> Falta {f}
            </li>
          )) : (
            <li className="flex items-center gap-2">
              <span className="text-amber-500">⚠️</span> Error calculando la Meta Calórica
            </li>
          )}
        </ul>
      </div>
    );
  }

  const exclusions = anamnesis?.aversiones || [];
  const favorites = anamnesis?.alimentosFav || [];

  const caloricDiff = totalGeneratedKcal - targetCalories;
  const isWithinMargin = Math.abs(caloricDiff) <= 50;

  const handleGenerarPlanInteligente = async () => {
    if (!plantillaSeleccionada) {
      setErrorIA("Por favor, selecciona una plantilla primero.");
      return;
    }

    if (isGeneratingRef.current) return;

    isGeneratingRef.current = true;
    setIsLoadingIA(true);
    setErrorIA(null);

    const nuevaSemanaBase: Record<string, MealOutput[]> = {};
    diasSemana.forEach((dia, index) => {
      nuevaSemanaBase[dia] = generateMagicDiet(targetCalories, exclusions, favorites, index);
    });

    try {
      const pacienteSerializado = JSON.parse(JSON.stringify(paciente));
      const efcaTotal = paciente?.efcaRespuesta?.respuestas && Array.isArray((paciente.efcaRespuesta as any).respuestas)
        ? (paciente.efcaRespuesta as any).respuestas.reduce((acc: number, val: any) => acc + Number(val), 0)
        : null;

      const pacienteConOverride = overrideKcal
        ? { ...pacienteSerializado, override_kcal_objetivo: parseInt(overrideKcal) }
        : pacienteSerializado;

      const response = await generarDietaConIAAction(nuevaSemanaBase, pacienteConOverride, efcaTotal);

      if (response.success && response.data) {
        setDietaSemanal(response.data);
        setDiaActivo('Día 1');
      } else {
        setErrorIA(response.error || "Error desconocido al generar dieta con IA.");
        if (response.data) {
          setDietaSemanal(response.data);
          setDiaActivo('Día 1');
        }
      }
    } catch (err: any) {
      setErrorIA(err.message || "Error de red o servidor al conectar con la IA.");
    } finally {
      setIsLoadingIA(false);
      isGeneratingRef.current = false;
    }
  };

  const handleSavePlan = async () => {
    if (!dietaSemanal['Día 1']) return;
    setIsSaving(true);
    setSaveMessage("");
    try {
      const resp = await guardarPlanNutricionalAction(
        paciente.id,
        dietaSemanal,
        targetCalories,
        objetivo || "Equilibrado"
      );
      if (resp.success) {
        setSaveMessage("✅ Plan guardado correctamente");
        setTimeout(() => setSaveMessage(""), 3000);
      } else {
        setSaveMessage(`❌ ${resp.error || "Error al guardar el plan"}`);
        setTimeout(() => setSaveMessage(""), 5000);
      }
    } catch (e) {
      setSaveMessage("❌ Error de red");
      setTimeout(() => setSaveMessage(""), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSwapOpen = (mealIndex: number, foodIndex: number) => {
    setActiveMealIdx(mealIndex);
    setActiveFoodIdx(foodIndex);
    setShowSwapModal(true);
  };

  // 🌟 FUNCIÓN CORREGIDA: No recalcula macros desde cero, conserva los originales
  const handleSwapSelect = (newFood: { id?: string, nombre: string, cantidad: number | string, unidad: string }) => {
    if (activeMealIdx === null || activeFoodIdx === null) return;

    const updatedDieta = { ...dietaSemanal };
    const diaData = updatedDieta[diaActivo];
    if (!diaData) return;

    // Creamos copias seguras
    const meal = { ...diaData[activeMealIdx] };
    const nuevosAlimentos = [...meal.alimentos];

    // Reemplazamos el alimento
    nuevosAlimentos[activeFoodIdx] = newFood;

    // Guardamos la comida actualizada conservando el objeto "macros" original
    diaData[activeMealIdx] = {
      ...meal,
      alimentos: nuevosAlimentos,
    };

    setDietaSemanal(updatedDieta);
    setShowSwapModal(false);
    setActiveMealIdx(null);
    setActiveFoodIdx(null);
  };

  const handleAddOpen = (mealIndex: number) => {
    setActiveMealIdx(mealIndex);
    setShowAddModal(true);
  };

  const handleAddConfirm = (newFood: { id?: string, nombre: string, cantidad: number, unidad: string, kcal?: number, prot?: number, carb?: number, fat?: number }) => {
    if (activeMealIdx === null) return;

    const updatedDieta = { ...dietaSemanal };
    const diaData = updatedDieta[diaActivo];
    if (!diaData) return;

    const meal = diaData[activeMealIdx];
    const nuevosAlimentos = [...meal.alimentos, newFood];
    const nuevosMacros = calculateMealMacros(nuevosAlimentos);

    diaData[activeMealIdx] = {
      ...meal,
      alimentos: nuevosAlimentos,
      macros: nuevosMacros
    };

    setDietaSemanal(updatedDieta);
    setShowAddModal(false);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-4 gap-6 py-2 animate-in fade-in duration-700">

      <div className="xl:col-span-3 space-y-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <div className="flex flex-row items-center justify-between w-full py-3 px-5 bg-white rounded-xl border border-slate-100 shadow-sm mb-6">
            <div className="flex items-center gap-3 flex-shrink min-w-0">
              <div className="p-2 bg-blue-600 rounded-lg shadow-sm shrink-0">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-slate-800 truncate">Plan Semanal IA</h2>
              </div>
            </div>

            <div className="flex flex-row items-center gap-3 shrink-0">
              <select
                className="bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold py-2.5 px-3 rounded-lg focus:ring-2 focus:ring-blue-500 transition-all cursor-pointer hover:bg-slate-100 w-64 min-w-[240px] truncate"
                value={plantillaSeleccionada}
                onChange={(e) => setPlantillaSeleccionada(e.target.value)}
              >
                <option value="" disabled>Seleccionar...</option>
                {plantillasDB.map(opt => (
                  <option key={opt.id} value={opt.id}>{opt.nombrePlantilla}</option>
                ))}
              </select>
              <button
                onClick={handleGenerarPlanInteligente}
                disabled={isLoadingIA}
                className={`px-4 py-2.5 rounded-lg font-bold text-xs uppercase tracking-widest transition-all shadow-sm flex items-center justify-center gap-2 active:scale-95 whitespace-nowrap ${isLoadingIA
                  ? 'bg-purple-400 text-white cursor-not-allowed'
                  : 'bg-purple-600 hover:bg-purple-700 text-white'
                  }`}
              >
                {!isLoadingIA && <Sparkles className="w-3.5 h-3.5" />}
                {isLoadingIA ? 'Generando...' : '✨ Generar con IA'}
              </button>
            </div>
          </div>

          <div className="w-full bg-gradient-to-br from-slate-50 to-blue-50/40 border border-slate-200 rounded-2xl p-4 mb-6">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-1.5">
              🩺 Confirmación de Criterios Pre-Generación
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
              <div className="bg-white rounded-xl border border-slate-100 p-3 text-center shadow-sm">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">TMB</p>
                <p className="text-lg font-black text-slate-800">{Math.round(evolucionReciente?.tmbCalculada || tmbMotor)}</p>
                <p className="text-[9px] text-slate-400">kcal/día</p>
              </div>
              <div className="bg-white rounded-xl border border-slate-100 p-3 text-center shadow-sm">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">GET</p>
                <p className="text-lg font-black text-blue-700">{getCalculado}</p>
                <p className="text-[9px] text-slate-400">kcal/día × {factorActividad}</p>
              </div>
              <div className="bg-white rounded-xl border border-slate-100 p-3 text-center shadow-sm">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Objetivo</p>
                <p className="text-xs font-black text-emerald-700 leading-tight">{objetivo}</p>
              </div>
              <div className="bg-white rounded-xl border border-slate-100 p-3 text-center shadow-sm">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">IMC</p>
                <p className={`text-lg font-black ${imc >= 30 ? 'text-red-600' : imc >= 25 ? 'text-amber-600' : 'text-emerald-600'}`}>{imc > 0 ? imc.toFixed(1) : '—'}</p>
                <p className="text-[9px] text-slate-400">{imc >= 30 ? 'Obesidad' : imc >= 25 ? 'Sobrepeso → Mifflin' : imc > 0 ? 'Normal → FAO/OMS' : 'Sin datos'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2">
              <span className="text-xs font-black text-amber-700 shrink-0">✏ Override kcal objetivo:</span>
              <input
                type="number"
                min="800" max="6000" step="50"
                placeholder={`${targetCaloriesAuto} (automático)`}
                value={overrideKcal}
                onChange={e => setOverrideKcal(e.target.value)}
                className="flex-1 bg-white border border-amber-200 rounded-lg px-3 py-1.5 text-sm font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              {overrideKcal && (
                <button type="button" onClick={() => setOverrideKcal("")} className="text-xs text-amber-600 hover:text-amber-800 font-bold">Resetear</button>
              )}
            </div>
          </div>

          {errorIA && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-start gap-3 fade-in duration-300">
              <AlertCircle className="w-5 h-5 mt-0.5 shrink-0" />
              <p className="font-medium text-sm">{errorIA}</p>
            </div>
          )}

          <div className="flex flex-wrap gap-2 mb-6 border-b border-slate-100 pb-4">
            {diasSemana.map(dia => (
              <button
                key={dia}
                onClick={() => setDiaActivo(dia)}
                className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${diaActivo === dia
                  ? 'bg-slate-800 text-white shadow-lg shadow-slate-200 -translate-y-0.5'
                  : 'bg-white text-slate-400 border border-slate-200 hover:border-slate-800 hover:text-slate-800'
                  }`}
              >
                {dia}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-6 w-full">
            {menuActual && menuActual.length > 0 ? (
              menuActual.map((meal, idx) => (
                <MealCard
                  key={idx}
                  title={meal.titulo}
                  icon={
                    meal.titulo === 'Desayuno' ? '🍳' :
                      meal.titulo === 'Media Mañana' ? '🍎' :
                        meal.titulo === 'Almuerzo' ? '🥘' :
                          meal.titulo === 'Media Tarde' ? '🥨' :
                            meal.titulo === 'Cena' ? '🥗' : '🥣'
                  }
                  time={meal.hora}
                  foods={meal.alimentos}
                  macros={meal.macros || { calorias: 0, prot: 0, carb: 0, gras: 0 }}
                  onSwapFood={(foodIdx) => handleSwapOpen(idx, foodIdx)}
                  onAddFood={() => handleAddOpen(idx)}
                />
              ))
            ) : isLoadingPlan ? (
              <div className="col-span-full flex flex-col items-center justify-center py-20 bg-slate-50/50 rounded-[2rem] border-4 border-dashed border-slate-100">
                <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-sm mb-4 animate-pulse">
                  <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
                </div>
                <p className="text-blue-500 font-bold text-sm text-center max-w-[200px]">
                  Cargando plan activo...
                </p>
              </div>
            ) : (
              <div className="col-span-full flex flex-col items-center justify-center py-20 bg-slate-50/50 rounded-[2rem] border-4 border-dashed border-slate-100">
                <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-sm mb-4">
                  <Clock className="w-8 h-8 text-slate-200" />
                </div>
                <p className="text-slate-400 font-bold text-sm text-center max-w-[200px]">
                  Aún no hay dieta para el <span className="text-slate-600">{diaActivo}</span>. Selecciona una plantilla y genera el menú.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="xl:col-span-1 space-y-4">
        <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 shadow-sm sticky top-6">
          <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2">
            <TrendingUp className="w-4 h-4" /> Resumen y Objetivos
          </h3>

          <div className="space-y-6">
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-[0_2px_10px_rgb(0,0,0,0.02)]">
              <div className="flex justify-between items-center mb-4">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Energía Consumida</span>
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${isWithinMargin ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500'}`}>
                  {isWithinMargin ? 'Logrado' : 'Calculando...'}
                </span>
              </div>
              <div className="flex items-baseline gap-1 mb-2">
                <span className="text-3xl font-black text-slate-800">{totalGeneratedKcal}</span>
                <span className="text-sm font-bold text-slate-400">/ {targetCalories} kcal</span>
              </div>
              <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-1000 ${isWithinMargin ? 'bg-[#00C853]' : 'bg-slate-400'}`}
                  style={{ width: `${Math.min(100, (totalGeneratedKcal / targetCalories) * 100)}%` }}
                ></div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-start gap-4">
                <div className="p-2 bg-blue-50 rounded-lg">
                  <TrendingUp className="w-4 h-4 text-blue-600" />
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Estrategia</p>
                  <p className="text-xs font-black text-slate-700 uppercase">{objetivo}</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="p-2 bg-amber-50 rounded-lg">
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Aversiones (Shield)</p>
                  <p className="text-xs font-bold text-slate-600">{exclusions.length > 0 ? exclusions.join(', ') : 'Ninguna'}</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="p-2 bg-emerald-50 rounded-lg">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Desglose de Macros (Resultado)</p>
                  <div className="flex gap-3 mt-1">
                    <div className="flex flex-col">
                      <span className="text-[9px] font-bold text-slate-400 uppercase">Prot</span>
                      <span className="text-xs font-black text-slate-700">{Math.round(totalMacros.prot)}g</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[9px] font-bold text-slate-400 uppercase">Carb</span>
                      <span className="text-xs font-black text-slate-700">{Math.round(totalMacros.carb)}g</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[9px] font-bold text-slate-400 uppercase">Gras</span>
                      <span className="text-xs font-black text-slate-700">{Math.round(totalMacros.gras)}g</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3 mt-6">
              {saveMessage && (
                <div className="text-center text-sm font-bold animate-in fade-in duration-300">
                  {saveMessage}
                </div>
              )}
              <button
                onClick={handleSavePlan}
                disabled={isSaving || !dietaSemanal['Día 1']}
                className={`w-full text-white rounded-xl py-4 font-black text-sm transition-all flex items-center justify-center gap-2 ${isSaving || !dietaSemanal['Día 1'] ? 'bg-slate-300 cursor-not-allowed' : 'bg-slate-800 hover:bg-slate-900 active:scale-95'
                  }`}
              >
                {isSaving ? "Guardando..." : "💾 Guardar Plan"}
              </button>
              <button
                onClick={() => setShowPDF(true)}
                disabled={!dietaSemanal['Día 1']}
                className={`w-full rounded-xl py-4 font-black text-sm transition-all flex items-center justify-center gap-2 ${dietaSemanal['Día 1']
                  ? 'border border-emerald-600 text-emerald-600 hover:bg-emerald-50 bg-transparent active:scale-95'
                  : 'bg-slate-100 text-slate-400 cursor-not-allowed border border-transparent'
                  }`}
              >
                📄 Exportar PDF
              </button>
            </div>
          </div>
        </div>

        <div className="bg-blue-50/50 p-4 border border-blue-100 rounded-2xl flex gap-3">
          <Info className="w-5 h-5 text-blue-500 shrink-0" />
          <p className="text-[10px] font-bold text-blue-700 leading-normal">
            Este generador escala las cantidades basándose en el <strong>Factor de Actividad ({factorActividad})</strong> detectado en la anamnesis del paciente.
          </p>
        </div>
      </div>

      {/* 🌟 AQUÍ ESTÁ EL MODAL CONECTADO Y FUNCIONANDO */}
      <SwapModal
        isOpen={showSwapModal}
        onClose={() => setShowSwapModal(false)}
        mealKey={activeMealIdx !== null ? menuActual?.[activeMealIdx]?.titulo || '' : ''}
        itemToReplace={
          (activeMealIdx !== null && activeFoodIdx !== null)
            ? menuActual?.[activeMealIdx]?.alimentos[activeFoodIdx] || null
            : null
        }
        onSelectAlternative={handleSwapSelect}
      />

      <AddCustomFoodModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onAdd={handleAddConfirm}
      />

      {showPDF && (
        <ReporteNutricionalPDF
          paciente={{ ...paciente, estatura_cm: tallaReal, talla: tallaReal, edad: edadCalc } as any}
          peso={pesoReal}
          talla={tallaReal}
          usuarioActivo={{ nombre: "Nutricionista Nutrisana" }}
          dietaSemanal={dietaSemanal}
          objetivoCalorico={targetCalories}
          onClose={() => setShowPDF(false)}
        />
      )}
    </div>
  );
};

export default GeneradorDietasView;
