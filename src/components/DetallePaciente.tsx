"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Paciente, PlantillaDieta } from "../types";
import ModalNuevoPaciente from "./ModalNuevoPaciente";
import ModalNuevoControl from "./ModalNuevoControl";
import GeneradorDietasView from "./GeneradorDietasView";
import ModalAgendarCita from "./ModalAgendarCita";
import { getPacienteById } from "@/actions/paciente.actions";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  Cell
} from "recharts";
import { Sparkles, AlertCircle, TrendingUp, Info } from 'lucide-react';
import TablaHistorialControles from "./TablaHistorialControles";
import BotonGenerarEfca from "@/components/BotonGenerarEfca";
import { resetearEfcaRespuesta } from "@/actions/efca.actions";
import { generarUrlDescargaAction, subirDocumentoManualAction, eliminarDocumentoAction } from "@/actions/ocr.actions";

interface DetallePacienteProps {
  paciente: Paciente;
  plantillas: PlantillaDieta[];
  onVolver: () => void;
  onGenerarDieta: (plantilla: PlantillaDieta, nuevaMetaCalorica: number) => void;
}

// === SUB-COMPONENTE: INDICADOR DE VARIACIÓN (DELTA) ===
const DeltaBadge = ({ actual, previo, tipo }: {
  actual: number | string,
  previo: number | string,
  tipo: 'baja_es_bueno' | 'sube_es_bueno'
}) => {
  const nActual = parseFloat(String(actual));
  const nPrevio = parseFloat(String(previo));

  if (isNaN(nActual) || isNaN(nPrevio) || nPrevio === 0) return null;

  const diff = nActual - nPrevio;
  if (Math.abs(diff) < 0.1) return null;

  const isGood = tipo === 'baja_es_bueno' ? diff < 0 : diff > 0;
  const color = isGood ? 'text-emerald-500 bg-emerald-50 border-emerald-100' : 'text-red-500 bg-red-50 border-red-100';
  const icon = diff > 0 ? '↑' : '↓';

  return (
    <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md border text-[10px] font-black ml-2 ${color} animate-in fade-in zoom-in duration-300`}>
      {icon} {Math.abs(diff).toFixed(1)}
    </span>
  );
};

// === SUB-COMPONENTE: HELPER PARA FORMATEO SEGURO ===
const safeFixed = (val: any, decimals: number = 1) => {
  const n = parseFloat(String(val));
  if (isNaN(n) || !isFinite(n)) return "Error";
  return n.toFixed(decimals);
};

export default function DetallePaciente({ paciente, plantillas, onVolver, onGenerarDieta }: DetallePacienteProps) {
  const [tabActivo, setTabActivo] = useState<"bioimpedancia" | "preferencias" | "archivos" | "dieta" | "historial">("bioimpedancia");
  const [plantillaSeleccionada, setPlantillaSeleccionada] = useState<string>(plantillas[0]?.id || "");
  const [pacienteLocal, setPacienteLocal] = useState<Paciente>(paciente);
  const [editando, setEditando] = useState(false);
  const [controlActivo, setControlActivo] = useState<number>(0);
  const [modalNuevoControl, setModalNuevoControl] = useState(false);
  const [modalCita, setModalCita] = useState(false);
  const [alertaExito, setAlertaExito] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [confirmarEliminarResultados, setConfirmarEliminarResultados] = useState(false);

  useEffect(() => {
    const fetchDetalle = async () => {
      if (!paciente?.id) return;
      try {
        const res = await getPacienteById(paciente.id);
        if (res.success && res.data) {
          setPacienteLocal(res.data as any);
        } else {
          console.error("No se pudo hallar el detalle", res.error);
        }
      } catch (err) {
        console.error("Error en fetch getPacienteById:", err);
      }
    };
    setPacienteLocal(paciente);
    fetchDetalle();
  }, [paciente]);

  const onCitaSuccess = (mensaje: string) => {
    setAlertaExito(mensaje);
    setTimeout(() => setAlertaExito(""), 4000);
    getPacienteById(paciente.id).then(res => {
      if (res.success && res.data) setPacienteLocal(res.data as any);
    });
  }

  const [descargandoDocId, setDescargandoDocId] = useState<string | null>(null);
  const [viendoDocId, setViendoDocId] = useState<string | null>(null);

  const handleDescargarDocumento = async (idDocumento: string, urlPath: string, filename: string) => {
    try {
      setDescargandoDocId(idDocumento);
      const res = await generarUrlDescargaAction(urlPath, 'descargar', filename);
      if (res.success && res.url) {
        const a = document.createElement('a');
        a.href = res.url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      } else {
        setErrorMsg("Error al generar el link de descarga: " + (res.error || "Desconocido"));
      }
    } catch (err) {
      console.error("Error descargando:", err);
      setErrorMsg("No se pudo iniciar la descarga.");
    } finally {
      setDescargandoDocId(null);
    }
  };

  const handleVerDocumento = async (idDocumento: string, urlPath: string) => {
    try {
      setViendoDocId(idDocumento);
      const res = await generarUrlDescargaAction(urlPath, 'ver');
      if (res.success && res.url) {
        window.open(res.url, "_blank");
      } else {
        setErrorMsg("Error al abrir el documento: " + (res.error || "Desconocido"));
      }
    } catch (err) {
      console.error("Error abriendo:", err);
      setErrorMsg("No se pudo abrir el documento.");
    } finally {
      setViendoDocId(null);
    }
  };

  const [procesandoDocId, setProcesandoDocId] = useState<string | null>(null);
  const [documentoAEliminar, setDocumentoAEliminar] = useState<{ id: string, url: string } | null>(null);

  const confirmarEliminarDocumento = async () => {
    if (!documentoAEliminar) return;
    const { id: idDocumento, url: urlPath } = documentoAEliminar;

    try {
      setProcesandoDocId(idDocumento);
      const res = await eliminarDocumentoAction(idDocumento, urlPath);
      if (res.success) {
        const refresh = await getPacienteById(pacienteLocal.id);
        if (refresh.success && refresh.data) {
          setPacienteLocal(refresh.data as any);
        }
      } else {
        setErrorMsg("Error al eliminar el documento: " + (res.error || "Desconocido"));
      }
    } catch (err) {
      console.error("Error eliminando:", err);
      setErrorMsg("No se pudo eliminar el documento.");
    } finally {
      setProcesandoDocId(null);
      setDocumentoAEliminar(null);
    }
  };

  const [archivoManualPendiente, setArchivoManualPendiente] = useState<File | null>(null);

  const handleFileDrop = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setArchivoManualPendiente(e.target.files[0]);
      setShowModalCargaManual(true);
      e.target.value = '';
    }
  };

  const handleResetEfcaClick = () => {
    setConfirmarEliminarResultados(true);
  };

  const confirmarResetEfca = async () => {
    setConfirmarEliminarResultados(false);
    const res = await resetearEfcaRespuesta(pacienteLocal.id);
    if (res.success) {
      getPacienteById(pacienteLocal.id).then(r => {
        if (r.success && r.data) setPacienteLocal(r.data as any);
      });
    } else {
      setErrorMsg(res.error || "No se pudo resetear el test.");
    }
  };

  const [showModalCargaManual, setShowModalCargaManual] = useState(false);
  const [isSubmittingManual, setIsSubmittingManual] = useState(false);

  const handleCargaManual = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmittingManual(true);
    try {
      const formData = new FormData(e.currentTarget);
      formData.append('pacienteId', pacienteLocal.id);
      formData.append('nombrePaciente', pacienteLocal.nombre);

      if (archivoManualPendiente) {
        formData.set('file', archivoManualPendiente);
      }

      const res = await subirDocumentoManualAction(formData);
      if (res.success) {
        setShowModalCargaManual(false);
        setArchivoManualPendiente(null);
        const refresh = await getPacienteById(pacienteLocal.id);
        if (refresh.success && refresh.data) setPacienteLocal(refresh.data as any);
      } else {
        setErrorMsg(res.error || "Fallo al subir el documento.");
      }
    } catch (err) {
      console.error(err);
      setErrorMsg("Ocurrió un error inesperado al subir el documento.");
    } finally {
      setIsSubmittingManual(false);
    }
  };

  // === EXTRACCIÓN SEGURA DE DATOS (100% PRISMA BLINDADO) ===
  const citasTodas = (pacienteLocal as any)?.citas || [];
  const proximaCita = citasTodas.find((c: any) => c.estado === "PROGRAMADA");
  const citasHistorial = citasTodas.filter((c: any) => c.estado !== "PROGRAMADA");
  const tieneHistorial = citasHistorial.length > 0;

  // NÚCLEO BLINDADO: Priorizamos el array directo de `evoluciones` (si existe) para evitar fallos de anidación.
  const listaEvoluciones = (pacienteLocal as any)?.evoluciones || [];

  const citaActual = tieneHistorial ? (citasHistorial[controlActivo] || citasHistorial[0]) : null;
  const evolucionActual = listaEvoluciones.length > 0
    ? (listaEvoluciones[controlActivo] || listaEvoluciones[0])
    : (citaActual?.evolucion || {});

  const evolucionReciente = listaEvoluciones.length > 0
    ? listaEvoluciones[0]
    : (tieneHistorial ? (citasHistorial[0]?.evolucion || {}) : {});

  const puntajeEfcaTotal = pacienteLocal?.efcaRespuesta?.respuestas && Array.isArray((pacienteLocal.efcaRespuesta as any).respuestas)
    ? (pacienteLocal.efcaRespuesta as any).respuestas.reduce((acc: number, val: any) => acc + Number(val), 0)
    : null;

  const getEfcaRisk = (puntaje: number) => {
    if (puntaje <= 32) return { text: "Riesgo Bajo - Conducta Normativa", color: "text-emerald-600" };
    if (puntaje <= 48) return { text: "Riesgo Moderado - Comedor Incipiente", color: "text-amber-500" };
    if (puntaje <= 64) return { text: "Riesgo Alto - Ingesta Emocional", color: "text-orange-500" };
    return { text: "Riesgo Muy Alto - Altamente Emocional", color: "text-rose-600" };
  };

  const peso = evolucionActual.pesoKg || "-";
  const talla = (pacienteLocal as any)?.tallaCm || "-";
  const masaMuscular = evolucionActual.masaMuscularKg || "-";
  const grasaCorporal = evolucionActual.porcentajeGrasa || "-";
  const aguaTotal = evolucionActual.porcentajeAgua || "-";
  const grasaVisceral = evolucionActual.grasaVisceral || "-";
  const tasaBasal = evolucionActual.tmbCalculada || "-";

  const cintura_cm = evolucionActual.cinturaCm || "-";
  const cadera_cm = evolucionActual.caderaCm || "-";
  const abdomen_cm = evolucionActual.abdomenCm || "-";
  const cuello_cm = evolucionActual.cuelloCm || "-";
  const busto_espalda_cm = evolucionActual.bustoEspaldaCm || "-";

  const isVirtual = (pacienteLocal as any)?.sedePrimaria === "VIRTUAL";
  const fechaAltaReal = tieneHistorial
    ? new Date(citasTodas[citasTodas.length - 1].fechaHora).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })
    : "Sin fecha";
  const fechaControlReciente = tieneHistorial
    ? new Date(citasTodas[0].fechaHora).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })
    : "No registrado";

  const anam = (pacienteLocal as any)?.anamnesis || {};
  const condiciones = anam.condiciones?.length > 0 ? anam.condiciones.join(', ') : "-";
  const farmacos = anam.farmacos || "-";
  const suplementos = anam.suplementos || "-";
  const alergias = anam.alergias?.length > 0 ? anam.alergias.join(', ') : "-";
  const alimentosFrecuentes = anam.alimentosFav || [];
  const aversiones = anam.aversiones || [];
  const trampasStr = anam.alimentosTrampa || "";
  const bioquimica = anam.bioquimica || "-";
  const sexo = (pacienteLocal as any)?.sexo || "Masculino";

  const pesoNum = Number(peso) || 0;
  const tallaNum = Number(talla) || 0;
  const grasaNum = parseFloat(String(grasaCorporal));
  const cinturaNum = parseFloat(String(cintura_cm));
  const caderaNum = parseFloat(String(cadera_cm));

  const tallaMts = tallaNum > 0 ? tallaNum / 100 : 0;
  const imc = tallaMts > 0 && pesoNum > 0 ? pesoNum / (tallaMts * tallaMts) : null;
  const icc = cinturaNum > 0 && caderaNum > 0 ? cinturaNum / caderaNum : null;
  const pesoGrasa = pesoNum > 0 && grasaNum > 0 ? pesoNum * (grasaNum / 100) : null;

  const objetivo = anam?.objetivo || "Pérdida de Peso";
  const esGananciaMuscular = objetivo === "Ganancia Muscular";
  const labelMeta = esGananciaMuscular ? "META DE HIPERTROFIA" : "META DE RECOMPOSICIÓN";
  const metaInicialValRaw = pesoNum > 0 ? (pesoNum * (esGananciaMuscular ? 1.05 : 0.95)) : null;
  const metaInicialVal = metaInicialValRaw ? safeFixed(metaInicialValRaw, 1) : "-";

  const mathLog = (val: number) => (val > 0 ? Math.log10(val) : 0);
  const pesoFinal = Number(evolucionActual?.pesoKg || peso || 0);
  const tallaFinal = Number(evolucionActual?.tallaCm || talla || 0);

  let edadNum = Number((pacienteLocal as any)?.edad);
  if (!edadNum && (pacienteLocal as any)?.fechaNacimiento) {
    const birthDate = new Date((pacienteLocal as any).fechaNacimiento);
    const today = new Date();
    edadNum = today.getFullYear() - birthDate.getFullYear();
    if (today.getMonth() < birthDate.getMonth() || (today.getMonth() === birthDate.getMonth() && today.getDate() < birthDate.getDate())) {
      edadNum--;
    }
  }

  const sexoStr = String((pacienteLocal as any)?.sexo || "").toLowerCase();

  let tmbCalc = 0;
  if (pesoFinal > 0 && tallaFinal > 0 && edadNum > 0 && (sexoStr === 'masculino' || sexoStr === 'femenino' || sexoStr === 'hombre' || sexoStr === 'mujer')) {
    const baseTMB = (10 * pesoFinal) + (6.25 * tallaFinal) - (5 * edadNum);
    tmbCalc = (sexoStr === 'masculino' || sexoStr === 'hombre') ? baseTMB + 5 : baseTMB - 161;
  }

  let factorNum = 1.2;
  const nivelAct = (pacienteLocal as any)?.anamnesis?.nivelActividad || (pacienteLocal as any)?.anamnesis?.factorActividad || "";
  if (nivelAct) {
    if (nivelAct.includes("Ligera") || nivelAct.includes("Ligero")) factorNum = 1.375;
    else if (nivelAct.includes("Moderada") || nivelAct.includes("Moderado")) factorNum = 1.55;
    else if (nivelAct.includes("Intensa") || nivelAct.includes("Intenso")) factorNum = 1.725;
  }
  const factorAct = Number((evolucionActual as any)?.factorActividad || factorNum);

  let grasaNavy = 0;
  if (tallaNum > 0 && cuello_cm !== "-" && cintura_cm !== "-") {
    const cuelloNum = parseFloat(String(cuello_cm));
    if (sexo === "Masculino" || sexo === "Hombre") {
      const diff = cinturaNum - cuelloNum;
      if (diff > 0) grasaNavy = 495 / (1.0324 - 0.19077 * mathLog(diff) + 0.15456 * mathLog(tallaNum)) - 450;
    } else if (caderaNum > 0) {
      const sum = cinturaNum + caderaNum - cuelloNum;
      if (sum > 0) grasaNavy = 495 / (1.29579 - 0.35004 * mathLog(sum) + 0.22100 * mathLog(tallaNum)) - 450;
    }
  }

  const grasaEstimadaFinal = safeFixed(Math.max(0, grasaNavy), 1);
  const tmbFinal = isVirtual || !Number(tasaBasal) ? tmbCalc : Number(tasaBasal);
  const getFinal = Math.round(tmbFinal > 0 ? tmbFinal * factorAct : 0);

  const masaMagraRaw = (pesoNum - (pesoNum * (parseFloat(grasaEstimadaFinal) / 100)));
  const masaMagraEstimada = safeFixed(masaMagraRaw, 1);

  const evaluacionPrevia = listaEvoluciones.length > 1 ? listaEvoluciones[controlActivo + 1] : (citasTodas[controlActivo + 1]?.evolucion ?? {});
  const prevPeso = evaluacionPrevia?.pesoKg || "-";
  const prevMusculo = evaluacionPrevia?.masaMuscularKg || "-";
  const prevGrasa = evaluacionPrevia?.porcentajeGrasa || "-";
  const prevCintura = evaluacionPrevia?.cinturaCm || "-";

  const getClasificacionIMC = (val: number) => {
    if (val < 18.5) return { texto: "Bajo peso", card: "bg-blue-100 border-blue-200", num: "text-blue-900", badge: "text-blue-700" };
    if (val < 25) return { texto: "Normal", card: "bg-green-100 border-green-200", num: "text-green-900", badge: "text-green-700" };
    if (val < 30) return { texto: "Sobrepeso", card: "bg-yellow-100 border-yellow-200", num: "text-yellow-900", badge: "text-yellow-700" };
    if (val < 35) return { texto: "Obesidad I", card: "bg-orange-100 border-orange-200", num: "text-orange-900", badge: "text-orange-700" };
    return { texto: "Obesidad II+", card: "bg-red-100 border-red-200", num: "text-red-900", badge: "text-red-700" };
  };

  const getClasificacionICC = (val: number) => {
    if (val < 0.85) return { texto: "Riesgo bajo", card: "bg-green-100 border-green-200", num: "text-green-900", badge: "text-green-700" };
    if (val < 0.90) return { texto: "Riesgo moderado", card: "bg-yellow-100 border-yellow-200", num: "text-yellow-900", badge: "text-yellow-700" };
    return { texto: "Riesgo alto", card: "bg-red-100 border-red-200", num: "text-red-900", badge: "text-red-700" };
  };

  const evaluarNivelSegmento = (masaSegmentoKg?: number | null, zona?: 'brazo' | 'pierna' | 'tronco') => {
    const p = parseFloat(String(peso));
    if (!masaSegmentoKg || !p || isNaN(p) || p <= 0) return null;
    const pctMasa = (masaSegmentoKg / p) * 100;

    let minN = 0, maxN = 0;
    if (zona === 'brazo') { minN = 3.5; maxN = 4.5; }
    if (zona === 'pierna') { minN = 11.0; maxN = 13.0; }
    if (zona === 'tronco') { minN = 26.0; maxN = 29.0; }

    const pctInbody = Math.round((pctMasa / ((minN + maxN) / 2)) * 100);

    if (pctMasa < minN) return { texto: 'BAJO', pct: pctInbody, color: 'text-red-600', bg: 'bg-red-100', border: 'border-red-200' };
    if (pctMasa > maxN) return { texto: 'ALTO', pct: pctInbody, color: 'text-purple-600', bg: 'bg-purple-100', border: 'border-purple-200' };
    return { texto: 'NORMAL', pct: pctInbody, color: 'text-emerald-600', bg: 'bg-emerald-100', border: 'border-emerald-200' };
  };

  const evaluarNivelGrasaSegmental = (porcentaje?: number | null) => {
    if (porcentaje === null || porcentaje === undefined || isNaN(porcentaje)) return null;
    if (porcentaje < 80) return { texto: 'BAJO', color: 'text-rose-500', bg: 'bg-rose-50/30', border: 'border-rose-100/50' };
    if (porcentaje > 160) return { texto: 'ALTO', color: 'text-rose-700 font-extrabold', bg: 'bg-rose-100/80', border: 'border-rose-200' };
    return { texto: 'NORMAL', color: 'text-rose-600', bg: 'bg-rose-50/60', border: 'border-rose-100' };
  };

  // === CÁLCULOS PARA GRÁFICOS ===
  const pesoKg = parseFloat(String(evolucionActual.pesoKg || 0));
  const grasaPct = parseFloat(String(evolucionActual.porcentajeGrasa || 0));
  const musculoKg = parseFloat(String(evolucionActual.masaMuscularKg || 0));

  const grasaKg = (pesoKg * grasaPct) / 100;
  const restoKg = Math.max(0, pesoKg - grasaKg - musculoKg);

  const dataComposicion = [
    {
      name: "Composición",
      "Grasa Corporal": parseFloat(grasaKg.toFixed(1)),
      "Masa Muscular": parseFloat(musculoKg.toFixed(1)),
      Resto: parseFloat(restoKg.toFixed(1)),
    }
  ];

  return (
    <div className="bg-white p-6 rounded-2xl shadow border border-gray-100 h-full flex flex-col relative">
      <style>{`
        @media print {
          @page { size: A4; margin: 0; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; background-color: white; }
          .print-container { padding: 40px !important; }
        }
      `}</style>

      {errorMsg && (
        <div className="mb-4 bg-red-50 text-red-600 border border-red-200 p-3 rounded-xl text-sm font-bold animate-in fade-in zoom-in-95 duration-200 print:hidden">
          ⚠️ {errorMsg}
        </div>
      )}
      <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-4 border-b border-slate-100 pb-5 mb-5 relative">
        <div className="flex items-start gap-4 w-full xl:w-auto">
          <button
            onClick={onVolver}
            className="mt-1 text-slate-400 bg-slate-50 w-8 h-8 rounded-full flex items-center justify-center border border-slate-200 hover:bg-slate-100 hover:text-slate-800 transition print:hidden shrink-0"
            title="Volver a la lista"
          >
            <span>←</span>
          </button>

          <div className="flex flex-col gap-3 flex-1">
            <h2 className="text-4xl font-black text-slate-800 tracking-tight leading-none">{pacienteLocal?.nombre || "Cargando..."}</h2>

            <div className="flex flex-col gap-3 mt-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-slate-500 font-medium">
                <span className="bg-slate-50 px-2.5 py-0.5 rounded border border-slate-200 text-slate-600 font-bold flex items-center gap-1 shadow-sm">
                  ID: <span className="text-[10px] font-mono">{pacienteLocal?.id?.split('-')[0]}</span>
                </span>
                <span className="text-slate-300">|</span>
                <span className="font-bold text-slate-700">{edadNum} años</span>
                <span className="text-slate-300">|</span>
                {pacienteLocal?.sedePrimaria && (
                  <>
                    <span className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-700 text-[10px] font-black px-2 py-0.5 rounded border border-indigo-200 uppercase tracking-widest shadow-sm">
                      📍 {pacienteLocal.sedePrimaria.replace('_', ' ')}
                    </span>
                    <span className="text-slate-300">|</span>
                  </>
                )}
                {isVirtual && (
                  <span className="inline-flex items-center bg-blue-100 text-blue-700 text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wide">
                    🌐 Virtual
                  </span>
                )}
                {!isVirtual && (pacienteLocal as any)?.sedePrimaria && (
                  <span className="inline-flex items-center bg-slate-100 text-slate-700 text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wide border border-slate-200 shadow-sm">
                    🧬 {(pacienteLocal as any).sedePrimaria === "SAN_MIGUEL" ? "InBody 120" : (pacienteLocal as any).sedePrimaria === "SAN_BORJA" ? "InBody 770S" : "Tanita BC-568"}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-medium text-slate-600">
                <span className="inline-flex items-center gap-x-2">
                  <span className="text-slate-400">📅</span> Alta: <span className="font-bold text-slate-700">{fechaAltaReal}</span>
                </span>

                {tieneHistorial && (
                  <div className="flex items-center gap-x-3 bg-emerald-50/50 px-3 py-1 rounded-lg border border-emerald-100/50 print:hidden shadow-sm">
                    <span className="inline-flex items-center gap-x-2 text-emerald-700">
                      <span className="text-emerald-500">🏆</span> Control Reciente: <span className="font-bold text-emerald-900">{fechaControlReciente}</span>
                    </span>
                  </div>
                )}

                {tieneHistorial && (
                  <span className="inline-flex items-center gap-x-2 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg text-slate-500 text-[11px] font-bold uppercase tracking-widest">
                    <span className="text-emerald-500">✅</span> {citasHistorial.length} control(es)
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-end gap-2 w-full xl:w-auto print:hidden">
          <div className="flex items-center gap-3 pl-4 border-l-[3px] border-emerald-500 bg-slate-50 py-1.5 px-4 rounded-r-xl border border-y-slate-200 border-r-slate-200 justify-end shrink-0 shadow-sm min-w-[200px]">
            <div className="text-right">
              <span className="block text-[9px] text-emerald-600 font-black uppercase tracking-widest leading-none mb-1">Nutricionista A cargo</span>
              <span className="text-sm font-bold text-slate-700 leading-none block">{(pacienteLocal as any)?.nutricionista?.nombre || pacienteLocal?.nutricionista_asignado || "-"}</span>
            </div>
            <div className="w-10 h-10 bg-white shadow-inner rounded-full flex items-center justify-center text-emerald-700 font-black text-xs border border-emerald-100 shrink-0">
              {((pacienteLocal as any)?.nutricionista?.nombre || pacienteLocal?.nutricionista_asignado || "N")?.split(' ').map((n: string) => n[0]).join('').substring(0, 2)}
            </div>
          </div>

          <div className="flex flex-row items-center gap-3 w-full sm:w-auto justify-end">
            <button
              onClick={() => setEditando(true)}
              className="bg-slate-100 text-slate-600 border border-slate-200 px-4 py-2 h-[42px] rounded-lg text-xs font-bold uppercase tracking-widest hover:bg-slate-200 hover:text-slate-800 transition-all flex items-center gap-2 shadow-sm"
            >
              ✏️ Editar
            </button>
            <button
              onClick={() => setModalNuevoControl(true)}
              className="bg-emerald-600 text-white hover:bg-emerald-700 border border-emerald-700 px-6 py-2 h-[42px] rounded-lg text-xs font-black uppercase tracking-widest shadow-md transition-all duration-200 flex items-center gap-2"
            >
              <span className="inline-block text-emerald-200 text-sm mb-[1px]">+</span> NUEVO CONTROL
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 mb-8 print:hidden">
        <div className="xl:col-span-5 flex flex-col h-full">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col h-full bg-gradient-to-br from-white to-slate-50/50">
            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-4 flex items-center gap-2">
              <span className="text-blue-500">🗓️</span> Gestión de Agenda
            </h3>

            <div className="flex-1 flex flex-col justify-center">
              {proximaCita ? (
                <div className="flex items-center justify-between border border-dashed border-slate-300 bg-white rounded-xl p-3 pr-4 shadow-sm w-full">
                  <div className="flex items-center gap-4">
                    <div className="bg-slate-100 text-slate-600 rounded-lg p-2 flex flex-col items-center justify-center min-w-[3.5rem] border border-slate-200">
                      <span className="text-[10px] font-black uppercase leading-none opacity-90">{new Date(proximaCita.fechaHora).toLocaleDateString('es-PE', { month: 'short' })}</span>
                      <span className="text-xl font-black leading-none mt-1">{new Date(proximaCita.fechaHora).getDate()}</span>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase font-black tracking-widest text-blue-500 mb-0.5">Próxima Cita Activa</p>
                      <p className="text-base font-black text-slate-700 leading-none">{new Date(proximaCita.fechaHora).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                  </div>
                  <button onClick={() => setModalCita(true)} className="text-[10px] bg-slate-50 border border-slate-200 text-slate-500 font-bold uppercase tracking-wider px-3 py-2 rounded-md hover:bg-slate-100 transition-colors flex items-center gap-1 shadow-sm">
                    ✏️
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between border border-dashed border-emerald-200 bg-white rounded-xl p-3 px-4 shadow-sm w-full">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-slate-50 rounded-lg flex items-center justify-center border border-slate-100">
                      <span className="text-slate-300 text-lg">⚠️</span>
                    </div>
                    <div>
                      <p className="text-[9px] uppercase font-black tracking-[0.2em] text-slate-400 mb-0.5">Estado</p>
                      <p className="text-xs font-bold text-slate-400">Sin cita próxima</p>
                    </div>
                  </div>
                  <button onClick={() => setModalCita(true)} className="text-[10px] bg-emerald-50 border border-emerald-200 text-emerald-700 font-black uppercase tracking-wider px-4 py-2 rounded-lg hover:bg-emerald-100 transition-colors shadow-sm flex items-center gap-1">
                    <span className="text-emerald-500 leading-none">+</span> AGENDAR
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="xl:col-span-7 flex flex-col h-full">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col h-full relative overflow-hidden">
            <div className="absolute right-0 top-0 w-32 h-32 bg-emerald-50/50 rounded-bl-full pointer-events-none -z-0"></div>

            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600 mb-4 relative z-10 flex items-center gap-2">
              <span className="text-emerald-500">🧠</span> Psico-Nutrición (EFCA)
            </h3>

            <div className="flex-1 flex flex-col justify-center relative z-10">
              {pacienteLocal?.efcaRespuesta?.respuestas && Array.isArray((pacienteLocal.efcaRespuesta as any).respuestas) ? (
                <div className="bg-emerald-50/30 border border-emerald-100 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between w-full">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600">Matriz Completada</p>
                    </div>
                    {puntajeEfcaTotal !== null ? (
                      <p className={`text-xs font-bold mb-3 ${getEfcaRisk(puntajeEfcaTotal).color}`}>
                        {getEfcaRisk(puntajeEfcaTotal).text}
                      </p>
                    ) : (
                      <p className="text-xs font-medium text-emerald-800/70 mb-3">El paciente ha llenado la matriz clínica de 16 ítems.</p>
                    )}

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/pacientes/${pacienteLocal.id}/reporte-efca`}
                        target="_blank"
                        className="text-[10px] bg-white border border-emerald-200 text-emerald-700 font-black uppercase tracking-widest px-4 py-2 rounded-md hover:bg-emerald-50 transition-colors shadow-sm flex items-center gap-1.5"
                      >
                        <span className="text-xs">📄</span> VER REPORTE
                      </Link>
                      <button
                        onClick={handleResetEfcaClick}
                        className="text-[10px] bg-transparent border border-transparent font-bold text-red-500 hover:text-red-700 hover:bg-red-50 px-3 py-2 rounded-md transition flex items-center gap-1 uppercase tracking-widest"
                      >
                        Resetear
                      </button>
                    </div>
                  </div>

                  <div className="text-center bg-white px-5 py-3 rounded-xl border border-emerald-100 mt-4 sm:mt-0 shadow-sm shrink-0">
                    <p className="text-[9px] font-black text-emerald-400 uppercase tracking-[0.2em]">Puntaje</p>
                    <p className="text-3xl font-black text-emerald-700 leading-none mt-1 font-mono">
                      {(pacienteLocal.efcaRespuesta as any).respuestas.reduce((acc: number, val: any) => acc + Number(val), 0)}
                      <span className="text-sm font-bold text-emerald-300 ml-0.5">/80</span>
                    </p>
                  </div>
                </div>
              ) : (
                <div className="w-full">
                  <BotonGenerarEfca
                    pacienteId={pacienteLocal.id}
                    nombrePaciente={pacienteLocal.nombre}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

      </div>

      <div className="flex gap-8 border-b border-gray-100 mb-8 pt-2 print:hidden overflow-x-auto">
        <button
          onClick={() => setTabActivo("bioimpedancia")}
          className={`pb-4 px-1 text-xs font-black uppercase tracking-widest transition-all border-b-2 ${tabActivo === "bioimpedancia"
              ? "border-[#00C853] text-[#00C853]"
              : "border-transparent text-slate-400 hover:text-slate-600"
            }`}
        >
          Bioimpedancia
        </button>
        <button
          onClick={() => setTabActivo("preferencias")}
          className={`pb-4 px-1 text-xs font-black uppercase tracking-widest transition-all border-b-2 ${tabActivo === "preferencias"
              ? "border-[#00C853] text-[#00C853]"
              : "border-transparent text-slate-400 hover:text-slate-600"
            }`}
        >
          Anamnesis
        </button>
        <button
          onClick={() => setTabActivo("historial")}
          className={`pb-4 px-1 text-xs font-black uppercase tracking-widest transition-all border-b-2 ${tabActivo === "historial"
              ? "border-[#00C853] text-[#00C853]"
              : "border-transparent text-slate-400 hover:text-slate-600"
            }`}
        >
          Historial 📈
        </button>
        <button
          onClick={() => setTabActivo("archivos")}
          className={`pb-4 px-1 text-xs font-black uppercase tracking-widest transition-all border-b-2 ${tabActivo === "archivos"
              ? "border-[#00C853] text-[#00C853]"
              : "border-transparent text-slate-400 hover:text-slate-600"
            }`}
        >
          Expediente
        </button>
        <button
          onClick={() => setTabActivo("dieta")}
          className={`pb-4 px-1 text-xs font-black uppercase tracking-widest transition-all border-b-2 ${tabActivo === "dieta"
              ? "border-[#00C853] text-[#00C853]"
              : "border-transparent text-slate-400 hover:text-slate-600"
            }`}
        >
          Plan Nutricional ✨
        </button>
      </div>

      <div
        className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-4 print:overflow-visible print:pr-0 print-container"
        style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' } as any}
      >
        <div className="hidden print:block print:mb-6 pb-6 border-b-2 border-slate-800">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-black text-blue-600 tracking-tight">NUTRISANA SALUD</h1>
              <p className="text-lg font-bold text-slate-600">Reporte de Evaluación Nutricional</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-black text-slate-400 uppercase tracking-widest">Expediente Clínico</p>
              <p className="text-xs text-slate-500 font-medium">Generado el {new Date().toLocaleDateString('es-PE')}</p>
            </div>
          </div>
        </div>

        {tabActivo === "bioimpedancia" && (
          <div className="space-y-6 animate-in fade-in duration-300">

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgb(0,0,0,0.02)]">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Peso</label>
                <p className="mt-1 text-2xl font-black text-slate-800 flex items-center">
                  {peso !== "-" ? <>{peso}<span className="text-sm font-medium text-slate-400 ml-1">kg</span></> : "-"}
                  <DeltaBadge actual={peso} previo={prevPeso} tipo="baja_es_bueno" />
                </p>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgb(0,0,0,0.02)]">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Talla</label>
                <p className="mt-1 text-2xl font-black text-slate-800">
                  {talla !== "-" ? <>{talla}<span className="text-sm font-medium text-slate-400 ml-1">cm</span></> : "-"}
                </p>
              </div>
            </div>

            {!isVirtual && (
              <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
                <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-3 border-b border-slate-100 pb-2 flex items-center gap-2">
                  <span>📊</span> Radiografía de Composición
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col h-64">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4">Distribución del Peso Total ({pesoKg} kg)</label>
                    <div className="flex-1 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          layout="vertical"
                          data={dataComposicion}
                          margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                        >
                          <XAxis type="number" hide />
                          <YAxis type="category" dataKey="name" hide />
                          <Tooltip
                            cursor={{ fill: 'transparent' }}
                            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                          />
                          <Legend verticalAlign="bottom" iconType="circle" />
                          <Bar dataKey="Grasa Corporal" stackId="a" fill="#ef4444" radius={[4, 0, 0, 4]} barSize={40} />
                          <Bar dataKey="Masa Muscular" stackId="a" fill="#0ea5e9" barSize={40} />
                          <Bar dataKey="Resto" stackId="a" fill="#e5e7eb" radius={[0, 4, 4, 0]} barSize={40} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col h-64">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4">Nivel de Riesgo Metabólico (Grasa Visceral)</label>
                    <div className="flex-1 flex flex-col items-center justify-center">
                      <p className="text-4xl font-black text-slate-800 mb-2">
                        {grasaVisceral !== "-" ? grasaVisceral : <span className="text-xs text-gray-400 font-bold uppercase tracking-widest">Sin registro</span>}
                      </p>

                      <div className="w-full max-w-[200px] h-3 bg-gradient-to-r from-green-500 via-yellow-400 to-red-500 rounded-full relative mb-4 mt-2">
                        <div
                          className="absolute top-[-8px] w-4 h-4 bg-white border-2 border-slate-800 rounded-full shadow-md transition-all duration-1000"
                          style={{
                            left: `${Math.min(100, (Number(grasaVisceral) / 20) * 100)}%`,
                            transform: 'translateX(-50%)'
                          }}
                        ></div>
                      </div>

                      <div className="flex justify-between w-full max-w-[200px] text-[10px] font-bold text-slate-400 px-1">
                        <span>BAJO</span>
                        <span>ALTO</span>
                      </div>

                      {(() => {
                        const val = Number(grasaVisceral);
                        if (val < 10) return <p className="mt-4 text-xs font-bold text-green-600 bg-green-50 px-3 py-1 rounded-full border border-green-100">Riesgo Bajo (Óptimo)</p>;
                        if (val < 15) return <p className="mt-4 text-xs font-bold text-yellow-600 bg-yellow-50 px-3 py-1 rounded-full border border-yellow-100">Riesgo Moderado</p>;
                        return <p className="mt-4 text-xs font-bold text-red-600 bg-red-50 px-3 py-1 rounded-full border border-red-100">Riesgo Alto (Alerta)</p>;
                      })()}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div>
              <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-3 border-b border-slate-100 pb-2 flex items-center gap-2">
                <span>📏</span> Medidas Físicas (Cinta Métrica)
              </h3>
              <div className="flex flex-wrap gap-4">
                <div className="bg-indigo-50/30 p-3 rounded-xl border border-indigo-100 min-w-[120px] shadow-sm flex-1">
                  <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">Cintura</p>
                  <p className="text-lg font-black text-indigo-900 flex items-center">
                    {evolucionReciente?.cinturaCm ? <>{evolucionReciente.cinturaCm}<span className="text-xs font-medium text-indigo-400 ml-1">cm</span></> : "-"}
                    <DeltaBadge actual={evolucionReciente?.cinturaCm || cintura_cm} previo={prevCintura} tipo="baja_es_bueno" />
                  </p>
                </div>
                <div className="bg-indigo-50/30 p-3 rounded-xl border border-indigo-100 min-w-[120px] shadow-sm flex-1">
                  <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">Cadera</p>
                  <p className="text-lg font-black text-indigo-900">
                    {evolucionReciente?.caderaCm ? <>{evolucionReciente.caderaCm}<span className="text-xs font-medium text-indigo-400 ml-1">cm</span></> : "-"}
                  </p>
                </div>
                <div className="bg-indigo-50/30 p-3 rounded-xl border border-indigo-100 min-w-[120px] shadow-sm flex-1">
                  <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">Abdomen</p>
                  <p className="text-lg font-black text-indigo-900">
                    {evolucionReciente?.abdomenCm ? <>{evolucionReciente.abdomenCm}<span className="text-xs font-medium text-indigo-400 ml-1">cm</span></> : "-"}
                  </p>
                </div>
                <div className="bg-indigo-50/30 p-3 rounded-xl border border-indigo-100 min-w-[120px] shadow-sm flex-1">
                  <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">Cuello</p>
                  <p className="text-lg font-black text-indigo-900">
                    {evolucionReciente?.cuelloCm ? <>{evolucionReciente.cuelloCm}<span className="text-xs font-medium text-indigo-400 ml-1">cm</span></> : "-"}
                  </p>
                </div>
                <div className="bg-indigo-50/30 p-3 rounded-xl border border-indigo-100 min-w-[150px] shadow-sm flex-1">
                  <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">
                    {sexo === "Masculino" || sexo === "Hombre" ? "Espalda" : sexo === "Femenino" || sexo === "Mujer" ? "Busto" : "Busto/Espalda"}
                  </p>
                  <p className="text-lg font-black text-indigo-900">
                    {evolucionReciente?.bustoEspaldaCm ? <>{evolucionReciente.bustoEspaldaCm}<span className="text-xs font-medium text-indigo-400 ml-1">cm</span></> : "-"}
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-3 border-b border-slate-100 pb-2">Composición Corporal Global</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                <div className="bg-blue-50/30 p-4 rounded-xl border border-blue-100 shadow-sm">
                  <label className="text-[10px] font-bold text-blue-400 uppercase tracking-widest flex items-center">
                    Masa Muscular {isVirtual && <span className="ml-1 text-[8px] bg-blue-100 px-1 rounded">ESTIMADO</span>}
                  </label>
                  <p className="mt-1 text-xl font-black text-blue-800 flex items-center">
                    {isVirtual ? <>{masaMagraEstimada}<span className="text-sm font-medium text-blue-400 ml-1">kg</span></>
                      : masaMuscular !== "-" ? <>{masaMuscular}<span className="text-sm font-medium text-blue-400 ml-1">kg</span></>
                        : <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest leading-loose">Sin registro</span>}
                    <DeltaBadge actual={isVirtual ? masaMagraEstimada : masaMuscular} previo={prevMusculo} tipo="sube_es_bueno" />
                  </p>
                </div>

                <div className="bg-orange-50/30 p-4 rounded-xl border border-orange-100 shadow-sm">
                  <label className="text-[10px] font-bold text-orange-400 uppercase tracking-widest flex items-center">
                    Grasa Total {isVirtual && <span className="ml-1 text-[8px] bg-orange-100 px-1 rounded">ESTIMADO</span>}
                  </label>
                  <p className="mt-1 text-xl font-black text-orange-800 flex items-center">
                    {isVirtual ? <>{grasaEstimadaFinal}<span className="text-sm font-medium text-orange-400 ml-1">%</span></>
                      : grasaCorporal !== "-" ? <>{grasaCorporal}<span className="text-sm font-medium text-orange-400 ml-1">%</span></>
                        : <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest leading-loose">Sin registro</span>}
                    <DeltaBadge actual={isVirtual ? grasaEstimadaFinal : grasaCorporal} previo={prevGrasa} tipo="baja_es_bueno" />
                  </p>
                </div>

                {!isVirtual && (
                  <>
                    <div className="bg-cyan-50/30 p-4 rounded-xl border border-cyan-100 shadow-sm">
                      <label className="text-[10px] font-bold text-cyan-500 uppercase tracking-widest">Agua Corporal</label>
                      <p className="mt-1 text-xl font-black text-cyan-800">
                        {aguaTotal !== "-" ? <>{aguaTotal}<span className="text-sm font-medium text-cyan-400 ml-1">%</span></> : <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest leading-loose">Sin registro</span>}
                      </p>
                    </div>

                    <div className="bg-red-50/30 p-4 rounded-xl border border-red-100 shadow-sm">
                      <label className="text-[10px] font-bold text-red-400 uppercase tracking-widest">
                        {Number(grasaVisceral) > 50 || (evolucionActual?.modeloBalanza || "").toUpperCase().includes('770') ? "Área de Grasa Visceral" : "Grasa Visceral"}
                      </label>
                      <p className="mt-1 text-xl font-black text-red-800">
                        {grasaVisceral !== "-" ? <>{grasaVisceral}<span className="text-sm font-medium text-red-400 ml-1">{Number(grasaVisceral) > 50 || (evolucionActual?.modeloBalanza || "").toUpperCase().includes('770') ? "cm²" : "niv"}</span></> : <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest leading-loose">Sin registro</span>}
                      </p>
                    </div>
                  </>
                )}

                <div className="bg-emerald-50/30 p-4 rounded-xl border border-emerald-100 shadow-sm">
                  <label className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest flex items-center">
                    TMB {isVirtual && <span className="ml-1 text-[8px] bg-emerald-100 px-1 rounded">ESTIMADO</span>}
                  </label>
                  <div className="mt-1">
                    {Math.round(tmbFinal) > 0 ? (
                      <p className="text-xl font-black text-emerald-800">
                        {Math.round(tmbFinal)}<span className="text-sm font-medium text-emerald-400 ml-1">kcal</span>
                      </p>
                    ) : (
                      <p className="text-[10px] font-bold text-red-500 uppercase tracking-widest border border-red-200 bg-red-50 px-2 py-1 rounded inline-block">
                        Faltan Datos
                      </p>
                    )}
                  </div>
                </div>

                <div className="bg-emerald-900 p-4 rounded-xl border border-emerald-800 shadow-md">
                  <label className="text-[10px] font-bold text-emerald-300 uppercase tracking-widest">GET Dieta</label>
                  <div className="mt-1">
                    {getFinal > 0 ? (
                      <p className="text-xl font-black text-white">
                        {getFinal}<span className="text-sm font-medium text-emerald-400 ml-1">kcal</span>
                      </p>
                    ) : (
                      <p className="text-[10px] font-bold text-red-300 uppercase tracking-widest border border-red-400/30 bg-red-900/50 px-2 py-1 rounded inline-block">
                        Faltan Datos
                      </p>
                    )}
                  </div>
                </div>

                {!isVirtual && evolucionActual?.edadMetabolica && (
                  <>
                    <div className="bg-fuchsia-50/30 p-4 rounded-xl border border-fuchsia-100 shadow-sm">
                      <label className="text-[10px] font-bold text-fuchsia-400 uppercase tracking-widest">Edad Met.</label>
                      <p className="mt-1 text-xl font-black text-fuchsia-800">
                        {evolucionActual?.edadMetabolica ? <>{evolucionActual.edadMetabolica}<span className="text-sm font-medium text-fuchsia-400 ml-1">años</span></> : <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest leading-loose">Sin registro</span>}
                      </p>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-3 border-b border-slate-100 pb-2">Índices Clínicos y Metas</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {(() => {
                  const cls = imc !== null ? getClasificacionIMC(imc) : null;
                  return (
                    <div className={`p-4 rounded-xl border shadow-sm ${cls ? cls.card : "bg-slate-50 border-slate-100"}`}>
                      <label className="text-[10px] font-black uppercase tracking-widest text-current opacity-60 truncate block">IMC</label>
                      {imc !== null && cls && isFinite(imc) ? (
                        <div className="mt-1">
                          <p className={`text-2xl font-black ${cls.num} truncate`}>{imc.toFixed(1)}</p>
                          <span className={`text-[10px] font-black uppercase tracking-tighter px-2 py-0.5 rounded-full bg-white/50 border border-current/20 ${cls.badge} truncate inline-block max-w-full`}>{cls.texto}</span>
                        </div>
                      ) : <p className="mt-1 text-xs font-bold text-slate-400 uppercase tracking-widest border border-slate-200 bg-slate-100 px-2 py-1 rounded inline-block">Faltan datos</p>}
                    </div>
                  );
                })()}

                {(() => {
                  const cls = icc !== null ? getClasificacionICC(icc) : null;
                  return (
                    <div className={`p-4 rounded-xl border shadow-sm ${cls ? cls.card : "bg-slate-50 border-slate-100"}`}>
                      <label className="text-[10px] font-black uppercase tracking-widest text-current opacity-60 truncate block">ICC (Cintura/Cadera)</label>
                      {icc !== null && cls && isFinite(icc) ? (
                        <div className="mt-1">
                          <p className={`text-2xl font-black ${cls.num} truncate`}>{icc.toFixed(2)}</p>
                          <span className={`text-[10px] font-black uppercase tracking-tighter px-2 py-0.5 rounded-full bg-white/50 border border-current/20 ${cls.badge} truncate inline-block max-w-full`}>{cls.texto}</span>
                        </div>
                      ) : <p className="mt-1 text-xs font-bold text-slate-400 uppercase tracking-widest border border-slate-200 bg-slate-100 px-2 py-1 rounded inline-block">Faltan datos</p>}
                    </div>
                  );
                })()}

                <div className="p-4 rounded-xl border border-indigo-100 bg-indigo-50/20 shadow-sm hover:shadow transition">
                  <label className="text-[10px] font-black uppercase tracking-widest text-indigo-400 block mb-1">Peso de Grasa</label>
                  {isVirtual ? (
                    <p className="text-2xl font-black text-indigo-900 truncate">
                      {safeFixed((pesoNum * parseFloat(grasaEstimadaFinal)) / 100, 1)}
                      <span className="text-xs font-medium text-indigo-400 ml-1">kg (Est.)</span>
                    </p>
                  ) : pesoGrasa !== null && isFinite(pesoGrasa) ? (
                    <p className="text-2xl font-black text-indigo-900 truncate">{pesoGrasa.toFixed(1)}<span className="text-sm font-medium text-indigo-400 ml-1">kg</span></p>
                  ) : <p className="mt-1 text-xs font-bold text-slate-400 uppercase tracking-widest border border-slate-200 bg-slate-100 px-2 py-1 rounded inline-block">Faltan datos</p>}
                </div>

                <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50 shadow-sm">
                  <label className="text-[10px] font-black uppercase tracking-widest text-emerald-600">{labelMeta}</label>
                  <p className="mt-1 text-2xl font-black text-emerald-900">
                    {metaInicialVal}<span className="text-sm font-medium text-emerald-400 ml-1">kg</span>
                  </p>
                  <p className="text-[9px] text-emerald-500 font-bold uppercase tracking-tighter mt-1">
                    {esGananciaMuscular ? "Objetivo: Aumento de Masa Magra" : "Objetivo: Recomposición de Tejido"}
                  </p>
                </div>
              </div>
            </div>

            {isVirtual ? (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 text-center shadow-inner my-6">
                <span className="text-2xl opacity-50 block mb-2">🌐</span>
                <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">Análisis segmental no disponible para modalidad virtual</p>
              </div>
            ) : evolucionReciente && (
              <div className="print:break-inside-avoid space-y-6">
                <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-3 border-b border-slate-100 pb-2 flex items-center gap-2">
                  <span>📊</span> Biometría Segmental Comparativa (Músculo vs. Grasa)
                </h3>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* --- SILUETA 1: MASA MAGRA (MÚSCULO) --- */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center relative overflow-hidden py-10 px-4">
                    <div className="absolute top-4 left-4 flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                      <h4 className="text-sm font-black text-slate-800 uppercase tracking-wider">Masa Magra Segmental</h4>
                    </div>

                    <div className="relative w-full max-w-[420px] mx-auto h-[450px] mt-6">
                      <img
                        src="/grafico_silueta.png"
                        alt="Silueta Masa Magra"
                        className="absolute inset-0 w-full h-full object-contain opacity-20 pointer-events-none z-0"
                      />

                      <div className="absolute top-[22%] left-[-2%] text-center w-[110px] z-10 flex flex-col items-center justify-center space-y-0.5">
                        <p className="font-bold text-slate-800 text-lg leading-none">
                          {evolucionReciente?.brazoIzqKg ?? "-"}<span className="text-xs font-medium text-slate-400 ml-0.5">kg</span>
                        </p>
                        <p className="font-bold text-emerald-600 text-xs leading-none mt-1">
                          {evolucionReciente?.brazoIzqPct ?? "-"}<span className="text-[10px] font-medium text-emerald-400 ml-0.5">% Ideal</span>
                        </p>
                        {(() => {
                          const n = evaluarNivelSegmento(evolucionReciente?.brazoIzqKg, 'brazo');
                          return (
                            <>
                              {n && <p className={`text-[9px] font-black uppercase tracking-tighter text-emerald-600 mt-1`}>{n.texto}</p>}
                            </>
                          );
                        })()}
                        <div className="border-b-2 border-dashed border-slate-200 w-12 md:w-16 mx-auto mt-1"></div>
                        <p className="text-[9px] md:text-xs uppercase font-semibold text-slate-500">Brazo Izq</p>
                      </div>

                      <div className="absolute top-[22%] right-[-2%] text-center w-[110px] z-10 flex flex-col items-center justify-center space-y-0.5">
                        <p className="font-bold text-slate-800 text-lg leading-none">
                          {evolucionReciente?.brazoDerKg ?? "-"}<span className="text-xs font-medium text-slate-400 ml-0.5">kg</span>
                        </p>
                        <p className="font-bold text-emerald-600 text-xs leading-none mt-1">
                          {evolucionReciente?.brazoDerPct ?? "-"}<span className="text-[10px] font-medium text-emerald-400 ml-0.5">% Ideal</span>
                        </p>
                        {(() => {
                          const n = evaluarNivelSegmento(evolucionReciente?.brazoDerKg, 'brazo');
                          return (
                            <>
                              {n && <p className={`text-[9px] font-black uppercase tracking-tighter text-emerald-600 mt-1`}>{n.texto}</p>}
                            </>
                          );
                        })()}
                        <div className="border-b-2 border-dashed border-slate-200 w-12 md:w-16 mx-auto mt-1"></div>
                        <p className="text-[9px] md:text-xs uppercase font-semibold text-slate-500">Brazo Der</p>
                      </div>

                      <div className="absolute top-[34%] left-1/2 -translate-x-1/2 text-center w-[130px] z-10 flex flex-col items-center justify-center space-y-0.5">
                        <p className="font-bold text-slate-800 text-lg leading-none">
                          {evolucionReciente?.troncoKg ?? "-"}<span className="text-xs font-medium text-slate-400 ml-0.5">kg</span>
                        </p>
                        <p className="font-bold text-emerald-600 text-xs leading-none mt-1">
                          {evolucionReciente?.troncoPct ?? "-"}<span className="text-[10px] font-medium text-emerald-400 ml-0.5">% Ideal</span>
                        </p>
                        {(() => {
                          const n = evaluarNivelSegmento(evolucionReciente?.troncoKg, 'tronco');
                          return (
                            <>
                              {n && <p className={`text-[9px] font-black uppercase tracking-tighter text-emerald-600 mt-1`}>{n.texto}</p>}
                            </>
                          );
                        })()}
                        <div className="border-b-2 border-dashed border-slate-200 w-16 md:w-24 mx-auto mt-1"></div>
                        <p className="text-[9px] md:text-xs uppercase font-semibold text-slate-500">Tronco</p>
                      </div>

                      <div className="absolute bottom-[15%] left-[18%] text-center w-[110px] z-10 flex flex-col items-center justify-center space-y-0.5">
                        <p className="font-bold text-slate-800 text-lg leading-none">
                          {evolucionReciente?.piernaIzqKg ?? "-"}<span className="text-xs font-medium text-slate-400 ml-0.5">kg</span>
                        </p>
                        <p className="font-bold text-emerald-600 text-xs leading-none mt-1">
                          {evolucionReciente?.piernaIzqPct ?? "-"}<span className="text-[10px] font-medium text-emerald-400 ml-0.5">% Ideal</span>
                        </p>
                        {(() => {
                          const n = evaluarNivelSegmento(evolucionReciente?.piernaIzqKg, 'pierna');
                          return (
                            <>
                              {n && <p className={`text-[9px] font-black uppercase tracking-tighter text-emerald-600 mt-1`}>{n.texto}</p>}
                            </>
                          );
                        })()}
                        <div className="border-b-2 border-dashed border-slate-200 w-12 md:w-16 mx-auto mt-1"></div>
                        <p className="text-[9px] md:text-xs uppercase font-semibold text-slate-500">Pierna Izq</p>
                      </div>

                      <div className="absolute bottom-[15%] right-[18%] text-center w-[110px] z-10 flex flex-col items-center justify-center space-y-0.5">
                        <p className="font-bold text-slate-800 text-lg leading-none">
                          {evolucionReciente?.piernaDerKg ?? "-"}<span className="text-xs font-medium text-slate-400 ml-0.5">kg</span>
                        </p>
                        <p className="font-bold text-emerald-600 text-xs leading-none mt-1">
                          {evolucionReciente?.piernaDerPct ?? "-"}<span className="text-[10px] font-medium text-emerald-400 ml-0.5">% Ideal</span>
                        </p>
                        {(() => {
                          const n = evaluarNivelSegmento(evolucionReciente?.piernaDerKg, 'pierna');
                          return (
                            <>
                              {n && <p className={`text-[9px] font-black uppercase tracking-tighter text-emerald-600 mt-1`}>{n.texto}</p>}
                            </>
                          );
                        })()}
                        <div className="border-b-2 border-dashed border-slate-200 w-12 md:w-16 mx-auto mt-1"></div>
                        <p className="text-[9px] md:text-xs uppercase font-semibold text-slate-500">Pierna Der</p>
                      </div>
                    </div>

                    <div className="mt-4 w-full bg-slate-50 border border-slate-100 rounded-xl p-4 text-center">
                      <p className="text-xs text-slate-500 font-bold uppercase tracking-wide">Distribución de Masa Magra</p>
                      <p className="text-[11px] text-slate-400 mt-1">Los porcentajes indican la suficiencia de masa muscular respecto a su peso ideal.</p>
                    </div>
                  </div>

                  {/* --- SILUETA 2: MASA GRASA --- */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center relative overflow-hidden py-10 px-4">
                    <div className="absolute top-4 left-4 flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                      <h4 className="text-sm font-black text-slate-800 uppercase tracking-wider">Masa Grasa Segmental</h4>
                    </div>

                    <div className="relative w-full max-w-[420px] mx-auto h-[450px] mt-6">
                      <img
                        src="/grafico_silueta.png"
                        alt="Silueta Masa Grasa"
                        className="absolute inset-0 w-full h-full object-contain opacity-20 pointer-events-none z-0"
                      />

                      <div className="absolute top-[22%] left-[-2%] text-center w-[110px] z-10 flex flex-col items-center justify-center space-y-0.5">
                        <p className="font-bold text-slate-800 text-lg leading-none">
                          {evolucionReciente?.brazoIzqGrasaKg ?? "-"}<span className="text-xs font-medium text-slate-400 ml-0.5">kg</span>
                        </p>
                        <p className="font-bold text-rose-600 text-xs leading-none mt-1">
                          {evolucionReciente?.brazoIzqGrasaPct ?? "-"}<span className="text-[10px] font-medium text-rose-400 ml-0.5">% Grasa</span>
                        </p>
                        {(() => {
                          const n = evaluarNivelGrasaSegmental(evolucionReciente?.brazoIzqGrasaPct);
                          return (
                            <>
                              {n && <p className={`text-[9px] font-black uppercase tracking-tighter ${n.color} mt-1`}>{n.texto}</p>}
                            </>
                          );
                        })()}
                        <div className="border-b-2 border-dashed border-slate-200 w-12 md:w-16 mx-auto mt-1"></div>
                        <p className="text-[9px] md:text-xs uppercase font-semibold text-slate-500">Brazo Izq</p>
                      </div>

                      <div className="absolute top-[22%] right-[-2%] text-center w-[110px] z-10 flex flex-col items-center justify-center space-y-0.5">
                        <p className="font-bold text-slate-800 text-lg leading-none">
                          {evolucionReciente?.brazoDerGrasaKg ?? "-"}<span className="text-xs font-medium text-slate-400 ml-0.5">kg</span>
                        </p>
                        <p className="font-bold text-rose-600 text-xs leading-none mt-1">
                          {evolucionReciente?.brazoDerGrasaPct ?? "-"}<span className="text-[10px] font-medium text-rose-400 ml-0.5">% Grasa</span>
                        </p>
                        {(() => {
                          const n = evaluarNivelGrasaSegmental(evolucionReciente?.brazoDerGrasaPct);
                          return (
                            <>
                              {n && <p className={`text-[9px] font-black uppercase tracking-tighter ${n.color} mt-1`}>{n.texto}</p>}
                            </>
                          );
                        })()}
                        <div className="border-b-2 border-dashed border-slate-200 w-12 md:w-16 mx-auto mt-1"></div>
                        <p className="text-[9px] md:text-xs uppercase font-semibold text-slate-500">Brazo Der</p>
                      </div>

                      <div className="absolute top-[34%] left-1/2 -translate-x-1/2 text-center w-[130px] z-10 flex flex-col items-center justify-center space-y-0.5">
                        <p className="font-bold text-slate-800 text-lg leading-none">
                          {evolucionReciente?.troncoGrasaKg ?? "-"}<span className="text-xs font-medium text-slate-400 ml-0.5">kg</span>
                        </p>
                        <p className="font-bold text-rose-600 text-xs leading-none mt-1">
                          {evolucionReciente?.troncoGrasaPct ?? "-"}<span className="text-[10px] font-medium text-rose-400 ml-0.5">% Grasa</span>
                        </p>
                        {(() => {
                          const n = evaluarNivelGrasaSegmental(evolucionReciente?.troncoGrasaPct);
                          return (
                            <>
                              {n && <p className={`text-[9px] font-black uppercase tracking-tighter ${n.color} mt-1`}>{n.texto}</p>}
                            </>
                          );
                        })()}
                        <div className="border-b-2 border-dashed border-slate-200 w-16 md:w-24 mx-auto mt-1"></div>
                        <p className="text-[9px] md:text-xs uppercase font-semibold text-slate-500">Tronco</p>
                      </div>

                      <div className="absolute bottom-[15%] left-[18%] text-center w-[110px] z-10 flex flex-col items-center justify-center space-y-0.5">
                        <p className="font-bold text-slate-800 text-lg leading-none">
                          {evolucionReciente?.piernaIzqGrasaKg ?? "-"}<span className="text-xs font-medium text-slate-400 ml-0.5">kg</span>
                        </p>
                        <p className="font-bold text-rose-600 text-xs leading-none mt-1">
                          {evolucionReciente?.piernaIzqGrasaPct ?? "-"}<span className="text-[10px] font-medium text-rose-400 ml-0.5">% Grasa</span>
                        </p>
                        {(() => {
                          const n = evaluarNivelGrasaSegmental(evolucionReciente?.piernaIzqGrasaPct);
                          return (
                            <>
                              {n && <p className={`text-[9px] font-black uppercase tracking-tighter ${n.color} mt-1`}>{n.texto}</p>}
                            </>
                          );
                        })()}
                        <div className="border-b-2 border-dashed border-slate-200 w-12 md:w-16 mx-auto mt-1"></div>
                        <p className="text-[9px] md:text-xs uppercase font-semibold text-slate-500">Pierna Izq</p>
                      </div>

                      <div className="absolute bottom-[15%] right-[18%] text-center w-[110px] z-10 flex flex-col items-center justify-center space-y-0.5">
                        <p className="font-bold text-slate-800 text-lg leading-none">
                          {evolucionReciente?.piernaDerGrasaKg ?? "-"}<span className="text-xs font-medium text-slate-400 ml-0.5">kg</span>
                        </p>
                        <p className="font-bold text-rose-600 text-xs leading-none mt-1">
                          {evolucionReciente?.piernaDerGrasaPct ?? "-"}<span className="text-[10px] font-medium text-rose-400 ml-0.5">% Grasa</span>
                        </p>
                        {(() => {
                          const n = evaluarNivelGrasaSegmental(evolucionReciente?.piernaDerGrasaPct);
                          return (
                            <>
                              {n && <p className={`text-[9px] font-black uppercase tracking-tighter ${n.color} mt-1`}>{n.texto}</p>}
                            </>
                          );
                        })()}
                        <div className="border-b-2 border-dashed border-slate-200 w-12 md:w-16 mx-auto mt-1"></div>
                        <p className="text-[9px] md:text-xs uppercase font-semibold text-slate-500">Pierna Der</p>
                      </div>
                    </div>

                    <div className="mt-4 w-full bg-slate-50 border border-slate-100 rounded-xl p-4 text-center">
                      <p className="text-xs text-slate-500 font-bold uppercase tracking-wide">Distribución de Masa Adiposa</p>
                      <p className="text-[11px] text-slate-400 mt-1">Muestra los kilos y el porcentaje de tejido adiposo localizado en cada segmento.</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="hidden print:block print:mt-10 print:pt-6 print:border-t print:border-gray-300">
              <div className="mb-12 p-6 bg-slate-50 border border-slate-200 rounded-2xl">
                <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                  <span>📝</span> Diagnóstico y Metas de Recomposición
                </h4>
                <p className="text-sm font-medium text-slate-700 leading-relaxed italic border-l-4 border-blue-500 pl-4 py-1">
                  "Objetivo inicial: Reducción del 5% del peso corporal enfocado en tejido adiposo, preservando la masa muscular."
                </p>
                <div className="mt-4 text-[10px] text-slate-400 font-medium">Nota: Plan de alimentación ajustado a requerimientos basales calculados por análisis de bioimpedancia clínica.</div>
              </div>

              <div className="flex flex-col items-center">
                <div className="text-slate-400 mb-2">___________________________</div>
                <p className="text-sm font-bold text-slate-800">Firma del Especialista</p>
                <p className="text-xs text-slate-500 mt-1">C.N.P. _________________</p>
                <p className="text-sm font-bold text-blue-600 mt-8 uppercase tracking-widest italic">Nutrisana Salud | Gracias por confiar en nosotros</p>
              </div>
            </div>
          </div>
        )}

        {tabActivo === "preferencias" && (
          <div className="space-y-8 animate-in fade-in duration-300 pb-10">

            <div>
              <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-4 border-b border-slate-100 pb-2">Historia Clínica</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white border border-gray-100 p-5 rounded-2xl shadow-[0_2px_10px_rgb(0,0,0,0.02)]">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-2">🩺 Preexistencias</h4>
                  <p className="text-slate-800 font-bold text-sm leading-relaxed">{condiciones}</p>
                </div>
                <div className="bg-white border border-gray-100 p-5 rounded-2xl shadow-[0_2px_10px_rgb(0,0,0,0.02)]">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-2">💊 Fármacos</h4>
                  <p className="text-slate-800 font-bold text-sm leading-relaxed">{farmacos}</p>
                </div>
                <div className="bg-white border border-gray-100 p-5 rounded-2xl shadow-[0_2px_10px_rgb(0,0,0,0.02)]">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-2">⚡ Suplementación</h4>
                  <p className="text-slate-800 font-bold text-sm leading-relaxed">{suplementos}</p>
                </div>
                <div className="bg-white border border-gray-100 p-5 rounded-2xl shadow-[0_2px_10px_rgb(0,0,0,0.02)]">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-2">⚠️ Alergias</h4>
                  <p className="text-slate-800 font-bold text-sm leading-relaxed">{alergias}</p>
                </div>
              </div>
            </div>

            {/* --- NUEVO BLOQUE: RECORDATORIO DE 24 HORAS --- */}
            <div className="mt-8 mb-8 animate-in slide-in-from-bottom-4 duration-500">
              <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-3 border-b border-slate-100 pb-2 flex items-center gap-2">
                <span>⏱️</span> Recordatorio de 24 Horas (Anamnesis Alimentaria)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  { label: "Ayunas", time: anam.horaAyunas, text: anam.textoAyunas },
                  { label: "Desayuno", time: anam.horaDesayuno, text: anam.textoDesayuno },
                  { label: "Media Mañana", time: anam.horaMediaManana, text: anam.textoMediaManana },
                  { label: "Almuerzo", time: anam.horaAlmuerzo, text: anam.textoAlmuerzo },
                  { label: "Media Tarde", time: anam.horaMediaTarde, text: anam.textoMediaTarde },
                  { label: "Cena", time: anam.horaCena, text: anam.textoCena },
                ].map((meal, idx) => (
                  <div key={idx} className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-center mb-2 border-b border-slate-50 pb-2">
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-emerald-600">{meal.label}</h4>
                      <span className="text-xs font-bold text-slate-500 bg-slate-50 px-2 py-0.5 rounded-md border border-slate-200 shadow-inner">
                        {meal.time || "--:--"}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-slate-700 whitespace-pre-line leading-relaxed">
                      {meal.text || <span className="text-xs text-slate-400 italic font-medium">Sin registro</span>}
                    </p>
                  </div>
                ))}
              </div>
            </div>
            {/* ---------------------------------------------- */}

            <div>
              <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-3 border-b border-slate-100 pb-2">Perfil Nutricional</h3>
              <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm space-y-5">

                <div>
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4 block">Alimentos de Consumo Frecuente:</h4>
                  {alimentosFrecuentes.length > 0 ? (
                    <div className="flex flex-wrap gap-2 mt-1">
                      {alimentosFrecuentes.map((alimento: string, idx: number) => (
                        <span key={idx} className="bg-green-50/30 text-green-900 border border-green-100/50 px-3 py-1.5 rounded-lg text-xs font-bold tracking-tight">
                          {alimento}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs font-bold text-slate-400 italic bg-gray-50/50 p-4 rounded-xl border border-gray-100">Sin datos registrados.</p>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-red-50/30 p-4 rounded-lg border border-red-100/50">
                    <h4 className="text-sm font-bold text-red-800 mb-2 flex items-center gap-2"><span>🚫</span> Alimentos Rechazados</h4>
                    {aversiones.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {aversiones.map((a: string, i: number) => (
                          <span key={i} className="bg-red-100 text-red-700 border border-red-200 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-tight">
                            {a}
                          </span>
                        ))}
                      </div>
                    ) : <p className="text-xs text-slate-400 italic">Sin registros</p>}
                  </div>

                  <div className="bg-amber-50/30 p-4 rounded-lg border border-amber-100/50">
                    <h4 className="text-sm font-bold text-amber-800 mb-2 flex items-center gap-2"><span>🍿</span> Comidas Trampa</h4>
                    {(() => {
                      const trampasArray = trampasStr
                        ? trampasStr.split(',').map((s: string) => s.trim()).filter(Boolean)
                        : [];
                      return trampasArray.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {trampasArray.map((trampa: string) => (
                            <span key={trampa} className="bg-amber-100 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-tight">
                              {trampa}
                            </span>
                          ))}
                        </div>
                      ) : <p className="text-xs text-slate-400 italic">Sin registros</p>;
                    })()}
                  </div>
                </div>

                <div className="bg-indigo-50/50 p-4 rounded-lg border border-indigo-100">
                  <h4 className="text-sm font-bold text-indigo-900 mb-1 flex items-center gap-2"><span>🔬</span> Datos de Laboratorio (Bioquímica):</h4>
                  <p className="text-sm text-indigo-800 whitespace-pre-line font-medium leading-relaxed">{bioquimica}</p>
                </div>
              </div>
            </div>

            <div className="animate-in slide-in-from-bottom-5 duration-500">
              <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-3 border-b border-slate-100 pb-2">Perfil Metabólico y Estilo de Vida</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">

                <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm hover:shadow-md transition">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Ritmo Digestivo</label>
                  <p className="font-bold text-slate-700 flex items-center gap-2">
                    <span className="text-lg">🌀</span> {anam.ritmoDigestivo || "Sin registro"}
                  </p>
                </div>

                <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm hover:shadow-md transition">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Ansiedad / Antojos</label>
                  <p className="font-bold text-slate-700 flex items-center gap-2">
                    <span className="text-lg">🍫</span> {anam.patronAnsiedad || "Controlada"}
                  </p>
                </div>

                <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm hover:shadow-md transition">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Hidratación Diaria</label>
                  <p className="font-bold text-slate-700 flex items-center gap-2">
                    <span className="text-lg">💧</span> {anam.hidratacionDiaria || "No especificado"}
                  </p>
                </div>

                <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm hover:shadow-md transition">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Descanso (Sueño)</label>
                  <p className="font-bold text-slate-700 flex items-center gap-2">
                    <span className="text-lg">💤</span> {anam.descansoSueno || "Sin registro"}
                  </p>
                </div>

                <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm hover:shadow-md transition">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Consumo de Tabaco</label>
                  <p className="font-bold text-slate-700 flex items-center gap-2">
                    <span className="text-lg">🚬</span> {anam.consumoTabaco || "No registrado"}
                  </p>
                </div>

                <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm hover:shadow-md transition">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Consumo de Alcohol</label>
                  <p className="font-bold text-slate-700 flex items-center gap-2">
                    <span className="text-lg">🍺</span> {anam.consumoAlcohol || "No registrado"}
                  </p>
                </div>

                <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm hover:shadow-md transition">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Nivel de Estrés</label>
                  <p className="font-bold text-slate-700 flex items-center gap-2">
                    <span className="text-lg">😰</span> {anam.nivelEstres || "No registrado"}
                  </p>
                </div>

                <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm hover:shadow-md transition">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Frecuencia de Comidas</label>
                  <p className="font-bold text-slate-700 flex items-center gap-2">
                    <span className="text-lg">🍽️</span> {anam.frecuenciaComidas || "No registrado"}
                  </p>
                </div>

                <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm hover:shadow-md transition">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Entorno de Entrenamiento</label>
                  <p className="font-bold text-slate-700 flex items-center gap-2">
                    <span className="text-lg">🏋️</span> {anam.entornoEntrenamiento || "No registrado"}
                  </p>
                </div>

                <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm hover:shadow-md transition">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Uso de Anticonceptivos</label>
                  <p className="font-bold text-slate-700 flex items-center gap-2">
                    <span className="text-lg">💊</span> {anam.usoAnticonceptivos || "No registrado"}
                  </p>
                </div>

                <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm hover:shadow-md transition">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Tipo de Paciente</label>
                  <p className="font-bold text-slate-700 flex items-center gap-2">
                    <span className="text-lg">👤</span> {anam.tipoPaciente || "No registrado"}
                  </p>
                </div>

                <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm hover:shadow-md transition md:col-span-2 lg:col-span-4">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Observaciones Generales</label>
                  <p className="font-bold text-slate-700 flex items-center gap-2" title={anam.observaciones || "Sin observaciones"}>
                    <span className="text-lg">📝</span> {anam.observaciones || "Sin observaciones"}
                  </p>
                </div>

                {(sexo === "Femenino" || sexo === "Mujer") && (() => {
                  const estado = anam.estadoHormonal || "No registrado";
                  let badgeClass = "bg-gray-100 text-gray-600 border-gray-200";
                  let badgeText = "Impacto Neutro / Sin Registro";

                  if (estado === "Menstruación" || estado === "Fase Lútea") {
                    badgeClass = "bg-orange-100 text-red-600 border-orange-200";
                    badgeText = "⚠️ Alta Retención (+500ml)";
                  } else if (estado === "Menopausia") {
                    badgeClass = "bg-purple-100 text-purple-700 border-purple-200";
                    badgeText = "🦴 Monitorear Densidad Ósea";
                  } else if (estado === "Embarazo") {
                    badgeClass = "bg-pink-100 text-pink-600 border-pink-200";
                    badgeText = "🤰 Ajuste Calórico (+300 kcal)";
                  }

                  const mostrarBadge = estado !== "Normal" && estado !== "No registrado";

                  return (
                    <div className="col-span-full bg-pink-50 border border-pink-100 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">🌸</span>
                        <div>
                          <h4 className="text-xs font-black text-pink-500 uppercase tracking-widest">Estado Hormonal Femenino</h4>
                          <p className="text-pink-800 font-bold text-sm tracking-tight">{estado}</p>
                        </div>
                      </div>
                      {mostrarBadge && (
                        <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase border ${badgeClass}`}>
                          {badgeText}
                        </div>
                      )}
                    </div>
                  );
                })()}

              </div>
            </div>

          </div>
        )}

        {tabActivo === "archivos" && (
          <div className="space-y-6">

            <div className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 relative group cursor-pointer hover:bg-slate-100 hover:border-slate-400 transition-colors duration-200">
              <div className="text-4xl mb-3 grayscale group-hover:grayscale-0 group-hover:-translate-y-1 transition duration-300">
                📁
              </div>
              <h3 className="text-sm font-bold text-slate-700">Arrastra aquí los reportes de InBody, Tanita o Análisis de Laboratorio, o haz clic para explorar</h3>
              <p className="text-xs text-slate-500 mt-2">Soporta PDF, JPG y PNG hasta 10MB</p>

              <input type="file" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" multiple={false} onChange={handleFileDrop} accept=".pdf,image/*" />
            </div>

            <div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Documentos Clínicos Recientes</h3>
                <button
                  onClick={() => setShowModalCargaManual(true)}
                  className="text-xs font-bold bg-white text-slate-600 border border-slate-200 hover:border-[#00C853] hover:text-[#00C853] flex items-center gap-2 px-3 py-1.5 rounded-lg transition-all"
                >
                  ➕ Añadir Documento Histórico
                </button>
              </div>

              <ul className="space-y-2">
                {pacienteLocal?.documentos && pacienteLocal.documentos.length > 0 ? (
                  pacienteLocal.documentos.map((doc: any) => {
                    const fechaDoc = doc.fecha ? new Date(doc.fecha) : new Date(doc.createdAt);
                    const fechaFormateada = fechaDoc.toISOString().split('T')[0];
                    const tipoDoc = doc.categoria || "Documento Clínico";
                    const nombreVisual = `${tipoDoc} - ${pacienteLocal.nombre} - ${fechaFormateada}`;

                    const tipoLimpio = tipoDoc.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, '_');
                    const pacienteLimpio = pacienteLocal.nombre.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, '_');
                    const ext = doc.nombre.includes('.') ? doc.nombre.split('.').pop() : 'pdf';
                    const nombreDescarga = `${tipoLimpio}_${pacienteLimpio}_${fechaFormateada}.${ext}`;

                    return (
                      <li key={doc.id} className="flex items-center justify-between p-4 bg-white border border-gray-100 rounded-2xl shadow-[0_2px_10px_rgb(0,0,0,0.02)] hover:shadow-md transition-all">
                        <div className="flex items-center gap-4">
                          <span className="text-2xl opacity-60">📄</span>
                          <div>
                            <p className="font-bold text-sm text-slate-700">{nombreVisual}</p>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Subido {new Date(doc.createdAt).toLocaleDateString('es-PE')}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleVerDocumento(doc.id, doc.url)}
                            disabled={viendoDocId === doc.id || descargandoDocId === doc.id || procesandoDocId === doc.id}
                            className="text-xs font-bold text-slate-600 hover:text-blue-600 flex items-center gap-2 px-4 py-2 rounded-xl hover:bg-blue-50 transition-all disabled:opacity-50"
                          >
                            {viendoDocId === doc.id ? "⏳..." : "👁️ Ver"}
                          </button>
                          <button
                            onClick={() => handleDescargarDocumento(doc.id, doc.url, nombreDescarga)}
                            disabled={descargandoDocId === doc.id || viendoDocId === doc.id || procesandoDocId === doc.id}
                            className="text-xs font-bold text-slate-600 hover:text-[#00C853] flex items-center gap-2 px-4 py-2 rounded-xl hover:bg-green-50 transition-all disabled:opacity-50"
                          >
                            {descargandoDocId === doc.id ? "⏳ Cargando..." : "⬇ Descargar"}
                          </button>
                          <button
                            onClick={() => setDocumentoAEliminar({ id: doc.id, url: doc.url })}
                            disabled={procesandoDocId === doc.id || descargandoDocId === doc.id || viendoDocId === doc.id}
                            className="text-xs font-bold text-slate-600 hover:text-red-600 flex items-center gap-2 px-4 py-2 rounded-xl hover:bg-red-50 transition-all disabled:opacity-50"
                          >
                            {procesandoDocId === doc.id ? "⏳ Eliminando..." : "🗑️ Eliminar"}
                          </button>
                        </div>
                      </li>
                    );
                  })
                ) : (
                  <li className="text-xs font-bold text-slate-400 italic bg-gray-50/50 p-4 rounded-xl border border-gray-100">
                    No hay documentos clínicos registrados.
                  </li>
                )}
              </ul>
            </div>

            {showModalCargaManual && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
                <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                  <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                    <h3 className="font-black text-lg text-slate-800">Añadir Documento Histórico</h3>
                    <button onClick={() => setShowModalCargaManual(false)} className="text-slate-400 hover:text-red-500">
                      ✖
                    </button>
                  </div>

                  <form onSubmit={handleCargaManual} className="p-6 space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">Tipo de Documento</label>
                      <select name="tipoDocumento" required className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-xl px-4 py-3 outline-none focus:border-[#00C853] focus:ring-2 focus:ring-[#00C853]/20 transition-all">
                        <option value="InBody 120">InBody 120</option>
                        <option value="InBody 770S">InBody 770S</option>
                        <option value="Tanita">Tanita</option>
                        <option value="Análisis de Sangre">Análisis de Sangre</option>
                        <option value="Perfil Tiroideo">Perfil Tiroideo</option>
                        <option value="Examen de Orina">Examen de Orina</option>
                        <option value="Informe Médico">Informe Médico</option>
                        <option value="Fotos de Progreso">Fotos de Progreso</option>
                        <option value="Otro">Otro</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">Fecha del Examen (Pasado)</label>
                      <input type="date" name="fechaHistorica" required className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-xl px-4 py-3 outline-none focus:border-[#00C853] focus:ring-2 focus:ring-[#00C853]/20 transition-all" />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">Archivo (PDF, JPG, PNG)</label>
                      {archivoManualPendiente ? (
                        <div className="flex items-center justify-between bg-green-50 px-4 py-3 rounded-xl border border-green-200">
                          <span className="text-sm font-semibold text-[#00C853] truncate pr-4">{archivoManualPendiente.name}</span>
                          <button type="button" onClick={() => setArchivoManualPendiente(null)} className="text-xs text-green-700 hover:text-red-500 font-bold">Cambiar</button>
                        </div>
                      ) : (
                        <input type="file" name="file" accept=".pdf,image/*" required className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-[#00C853] hover:file:bg-green-100 transition-all" />
                      )}
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                      <button type="button" onClick={() => setShowModalCargaManual(false)} className="px-4 py-2 text-sm font-bold text-slate-500 hover:text-slate-700 hover:bg-slate-50 rounded-xl transition-all">
                        Cancelar
                      </button>
                      <button type="submit" disabled={isSubmittingManual} className="px-6 py-2 text-sm font-bold text-white bg-[#00C853] hover:bg-[#00b048] rounded-xl shadow-md disabled:opacity-50 transition-all flex items-center gap-2">
                        {isSubmittingManual ? "⏳ Subiendo..." : "💾 Guardar"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

          </div>
        )}

        {tabActivo === "dieta" && (
          <GeneradorDietasView paciente={pacienteLocal} />
        )}

        {tabActivo === "historial" && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 pb-10">
            <TablaHistorialControles citas={citasTodas} />
          </div>
        )}

      </div>

      {editando && (
        <ModalNuevoPaciente
          pacienteAEditar={pacienteLocal}
          onCerrar={() => setEditando(false)}
          onGuardadoExitoso={async (pacienteActualizado) => {
            setEditando(false);
            const refresh = await getPacienteById(pacienteActualizado.id);
            if (refresh.success && refresh.data) {
              setPacienteLocal(refresh.data as any);
            } else {
              setPacienteLocal(pacienteActualizado);
            }
          }}
        />
      )}

      {modalNuevoControl && (
        <ModalNuevoControl
          paciente={pacienteLocal}
          onCerrar={() => setModalNuevoControl(false)}
          onGuardado={(pacienteActualizado) => {
            setPacienteLocal(pacienteActualizado);
            setControlActivo(0);
            setModalNuevoControl(false);
          }}
        />
      )}

      {modalCita && (
        <ModalAgendarCita
          pacienteId={pacienteLocal.id}
          nutricionistaId={(pacienteLocal as any)?.nutricionista?.id || ""}
          citaExistente={proximaCita}
          onClose={() => setModalCita(false)}
          onSuccess={onCitaSuccess}
        />
      )}

      {alertaExito && (
        <div className="fixed bottom-6 right-6 bg-slate-800 text-white px-6 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-in slide-in-from-bottom-5 z-[60]">
          <span className="text-xl text-[#00C853]">✓</span>
          <p className="font-bold text-sm tracking-wide">{alertaExito}</p>
        </div>
      )}

      {documentoAEliminar && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm text-center animate-in zoom-in-95 duration-200">
            <div className="mx-auto w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-4">
              <span className="text-3xl text-red-500">🗑️</span>
            </div>
            <h3 className="text-lg font-black text-slate-800 mb-2">¿Eliminar documento?</h3>
            <p className="text-sm text-slate-500 mb-6">Esta acción no se puede deshacer. El archivo se borrará permanentemente de la nube.</p>

            <div className="flex gap-3">
              <button
                onClick={() => setDocumentoAEliminar(null)}
                disabled={procesandoDocId !== null}
                className="flex-1 px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-all disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={confirmarEliminarDocumento}
                disabled={procesandoDocId !== null}
                className="flex-1 px-4 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-lg shadow-red-600/20 transition-all disabled:opacity-50 flex justify-center items-center gap-2"
              >
                {procesandoDocId ? "⏳ Eliminando..." : "Eliminar"}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmarEliminarResultados && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm text-center animate-in zoom-in-95 duration-200">
            <div className="mx-auto w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-4">
              <span className="text-3xl text-red-500">🗑️</span>
            </div>
            <h3 className="text-lg font-black text-slate-800 mb-2">¿Eliminar resultados EFCA?</h3>
            <p className="text-sm text-slate-500 mb-6">Estás a punto de eliminar permanentemente los resultados del test de este paciente. Esta acción no se puede deshacer.</p>

            <div className="flex gap-3">
              <button
                onClick={() => setConfirmarEliminarResultados(false)}
                className="flex-1 px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-all"
              >
                Cancelar
              </button>
              <button
                onClick={confirmarResetEfca}
                className="flex-1 px-4 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-lg shadow-red-600/20 transition-all flex justify-center items-center gap-2"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
