"use client";

import React, { useState } from "react";
import { extraerDatosBalanzaAction } from "@/actions/ocr.actions";
import { Scale, Ruler, Brain, Target, Dumbbell, Flame, AlertTriangle, CheckCircle2, UploadCloud, Loader2 } from "lucide-react";

interface TabAntropometriaProps {
  register?: any;
  watch?: any;
  setValue?: any;
  errors?: any;
  // Añadimos soporte por si el Modal padre usa estado manual en lugar de Hook Form
  manejarCambio?: (campo: string, valor: any) => void;
  datosFormulario?: any;
  formData?: any;
  paciente?: any;
  sedeActual?: string;
}

export default function TabAntropometria({ register, watch, setValue, errors = {}, manejarCambio, datosFormulario = {}, formData = {}, paciente, sedeActual }: TabAntropometriaProps) {
  const formFallback = Object.keys(formData).length > 0 ? formData : datosFormulario;

  // 1. ESCÁNER ABSOLUTO: Buscamos la palabra "virtual" en cualquier rincón del estado
  const scanList = [
    sedeActual, 
    formFallback?.local, paciente?.local, 
    formFallback?.tipo_consulta, paciente?.tipo_consulta, 
    formFallback?.sede, paciente?.sede,
    formFallback?.sedePrimaria, paciente?.sedePrimaria,
    formFallback?.origen, paciente?.origen
  ];
  const isVirtual = scanList.some(val => val?.toString().toLowerCase().includes("virtual"));

  // Log de depuración para la consola del navegador
  console.log("Evaluación Antropometría -> Scan List:", scanList, "| Es Virtual:", isVirtual);

  // 2. ESCÁNER DE GÉNERO
  const generoList = [formFallback?.sexo, paciente?.sexo, formFallback?.genero, paciente?.genero];
  const esMujer = generoList.some(val => 
    ["f", "femenino", "mujer"].includes(val?.toString().toLowerCase().trim() || "")
  );
  const [isUploading, setIsUploading] = useState(false);
  const [ocrFeedback, setOcrFeedback] = useState<{ type: 'success' | 'error', message: string } | null>(null);
  
  const modeloBalanza = watch ? watch("modeloBalanza") || "" : formFallback?.modeloBalanza || "";

  const handleUploadBalanza = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setOcrFeedback(null);
    const formDataToUpload = new FormData();
    formDataToUpload.append("file", file);
    if (paciente?.id) {
      formDataToUpload.append("pacienteId", paciente.id);
    }

    try {
      const result = await extraerDatosBalanzaAction(formDataToUpload);

      if (result.success && result.data) {
        if (result.documentoExistente) {
           setOcrFeedback({ type: 'success', message: 'Datos extraídos. El PDF ya existía en el expediente clínico.' });
        } else if (paciente?.id) {
           setOcrFeedback({ type: 'success', message: 'Datos extraídos y PDF archivado en el Expediente.' });
        } else {
           setOcrFeedback({ type: 'success', message: 'Datos extraídos. El PDF se archivará al guardar el paciente.' });
           // Guardar el archivo pendiente para cuando se cree el paciente
           if (setValue) setValue("archivoOcrPendiente", file);
           if (manejarCambio) manejarCambio("archivoOcrPendiente", file);
           
           // También guardar la fecha extraída para el nombre del archivo
           const fechaEx = result.data.datos_generales.fecha_examen;
           if (fechaEx) {
             if (setValue) setValue("fecha_examen_ocr", fechaEx);
             if (manejarCambio) manejarCambio("fecha_examen_ocr", fechaEx);
           }
        }

        const p = result.data.datos_generales.peso_kg || 0;
        const t = result.data.datos_generales.talla_cm || 0;
        const gv = result.data.datos_generales.grasa_visceral_nivel || 0;
        const pGrasa = result.data.datos_generales.grasa_total_porcentaje || 0;
        const pMusculo = result.data.datos_generales.masa_musculoesqueletica_kg || 0;
        const pAgua = result.data.datos_generales.agua_corporal_litros || 0;
        const seg = result.data.analisis_segmental;

        // FIX DEFINITIVO: Forzamos la validación (shouldValidate: true)
        // Esto le dice al formulario "Oye, ya llené esto, quita el error de obligatorio"
        const rhfConfig = { shouldValidate: true, shouldDirty: true, shouldTouch: true };

        if (setValue) {
          if (result.data.datos_generales.modelo_balanza) {
            setValue("modeloBalanza", result.data.datos_generales.modelo_balanza, rhfConfig);
          }
          setValue("peso", p, rhfConfig);
          setValue("talla", t, rhfConfig);
          setValue("grasa_visceral", gv, rhfConfig);
          setValue("porcentaje_grasa_total", pGrasa, rhfConfig);
          setValue("porcentaje_musculo", pMusculo, rhfConfig);
          setValue("porcentaje_agua_total", pAgua, rhfConfig);
          setValue("anguloFase", result.data.datos_generales.angulo_fase || 0, rhfConfig);
          setValue("aguaIntracelular", result.data.datos_generales.agua_intracelular || 0, rhfConfig);
          setValue("aguaExtracelular", result.data.datos_generales.agua_extracelular || 0, rhfConfig);
          if (result.data.datos_generales.tasa_metabolica_basal) {
            setValue("tasa_metabolica_basal", result.data.datos_generales.tasa_metabolica_basal, rhfConfig);
          }
        }

        // Mapeo detallado de segmentos (Aplanado)
        if (result.data.analisis_segmental) {
          const s = result.data.analisis_segmental;
          if (setValue) {
             setValue("brazoDerKg", s.brazo_derecho?.magro_kg || 0, rhfConfig);
             setValue("brazoDerPct", s.brazo_derecho?.magro_ideal_pct || 0, rhfConfig);
             setValue("brazoIzqKg", s.brazo_izquierdo?.magro_kg || 0, rhfConfig);
             setValue("brazoIzqPct", s.brazo_izquierdo?.magro_ideal_pct || 0, rhfConfig);
             setValue("troncoKg", s.tronco?.magro_kg || 0, rhfConfig);
             setValue("troncoPct", s.tronco?.magro_ideal_pct || 0, rhfConfig);
             setValue("piernaDerKg", s.pierna_derecha?.magro_kg || 0, rhfConfig);
             setValue("piernaDerPct", s.pierna_derecha?.magro_ideal_pct || 0, rhfConfig);
             setValue("piernaIzqKg", s.pierna_izquierda?.magro_kg || 0, rhfConfig);
             setValue("piernaIzqPct", s.pierna_izquierda?.magro_ideal_pct || 0, rhfConfig);
          }
          if (manejarCambio) {
             manejarCambio("brazoDerKg", s.brazo_derecho?.magro_kg || 0);
             manejarCambio("brazoDerPct", s.brazo_derecho?.magro_ideal_pct || 0);
             manejarCambio("brazoIzqKg", s.brazo_izquierdo?.magro_kg || 0);
             manejarCambio("brazoIzqPct", s.brazo_izquierdo?.magro_ideal_pct || 0);
             manejarCambio("troncoKg", s.tronco?.magro_kg || 0);
             manejarCambio("troncoPct", s.tronco?.magro_ideal_pct || 0);
             manejarCambio("piernaDerKg", s.pierna_derecha?.magro_kg || 0);
             manejarCambio("piernaDerPct", s.pierna_derecha?.magro_ideal_pct || 0);
             manejarCambio("piernaIzqKg", s.pierna_izquierda?.magro_kg || 0);
             manejarCambio("piernaIzqPct", s.pierna_izquierda?.magro_ideal_pct || 0);
          }
        }

        // Mapeo detallado de Grasa Segmental (Aplanado)
        if (result.data.grasaSegmental) {
          const g = result.data.grasaSegmental;
          if (setValue) {
             setValue("brazoDerGrasaKg", g.brazoDerGrasaKg || 0, rhfConfig);
             setValue("brazoDerGrasaPct", g.brazoDerGrasaPct || 0, rhfConfig);
             setValue("brazoIzqGrasaKg", g.brazoIzqGrasaKg || 0, rhfConfig);
             setValue("brazoIzqGrasaPct", g.brazoIzqGrasaPct || 0, rhfConfig);
             setValue("troncoGrasaKg", g.troncoGrasaKg || 0, rhfConfig);
             setValue("troncoGrasaPct", g.troncoGrasaPct || 0, rhfConfig);
             setValue("piernaDerGrasaKg", g.piernaDerGrasaKg || 0, rhfConfig);
             setValue("piernaDerGrasaPct", g.piernaDerGrasaPct || 0, rhfConfig);
             setValue("piernaIzqGrasaKg", g.piernaIzqGrasaKg || 0, rhfConfig);
             setValue("piernaIzqGrasaPct", g.piernaIzqGrasaPct || 0, rhfConfig);
          }
          if (manejarCambio) {
             manejarCambio("brazoDerGrasaKg", g.brazoDerGrasaKg || 0);
             manejarCambio("brazoDerGrasaPct", g.brazoDerGrasaPct || 0);
             manejarCambio("brazoIzqGrasaKg", g.brazoIzqGrasaKg || 0);
             manejarCambio("brazoIzqGrasaPct", g.brazoIzqGrasaPct || 0);
             manejarCambio("troncoGrasaKg", g.troncoGrasaKg || 0);
             manejarCambio("troncoGrasaPct", g.troncoGrasaPct || 0);
             manejarCambio("piernaDerGrasaKg", g.piernaDerGrasaKg || 0);
             manejarCambio("piernaDerGrasaPct", g.piernaDerGrasaPct || 0);
             manejarCambio("piernaIzqGrasaKg", g.piernaIzqGrasaKg || 0);
             manejarCambio("piernaIzqGrasaPct", g.piernaIzqGrasaPct || 0);
          }
        }

        // Si el Modal usa estado manual (como tu página principal)
        if (manejarCambio) {
          if (result.data.datos_generales.modelo_balanza) {
            manejarCambio("modeloBalanza", result.data.datos_generales.modelo_balanza);
          }
          manejarCambio("peso", p);
          manejarCambio("talla", t);
          manejarCambio("grasa_visceral", gv);
          manejarCambio("porcentaje_grasa_total", pGrasa);
          manejarCambio("porcentaje_musculo", pMusculo);
          manejarCambio("porcentaje_agua_total", pAgua);
          manejarCambio("anguloFase", result.data.datos_generales.angulo_fase || 0);
          manejarCambio("aguaIntracelular", result.data.datos_generales.agua_intracelular || 0);
          manejarCambio("aguaExtracelular", result.data.datos_generales.agua_extracelular || 0);
          if (result.data.datos_generales.tasa_metabolica_basal) {
            manejarCambio("tasa_metabolica_basal", result.data.datos_generales.tasa_metabolica_basal);
          }
        }

      } else {
        setOcrFeedback({ type: 'error', message: result.error || 'Error analizando el documento clínico.' });
      }
    } catch (error) {
      console.error("OCR Error:", error);
      setOcrFeedback({ type: 'error', message: 'Caída de red procesando el archivo.' });
    } finally {
      setIsUploading(false);
    }
  };

  const EtiquetaMasaMagra = ({ kgField, pctField, label }: { kgField: string, pctField: string, label: string }) => {
    // Soportamos lectura dinámica tanto de React Hook Form como de Estado Manual
    const magro = watch ? watch(kgField) : datosFormulario?.[kgField];
    const ideal = watch ? watch(pctField) : datosFormulario?.[pctField];

    return (
      <div className="bg-white/90 border border-emerald-100 p-2 rounded-xl shadow-sm text-center backdrop-blur-sm min-w-[100px] relative">
        {register && (
          <>
            <input type="hidden" {...register(kgField)} />
            <input type="hidden" {...register(pctField)} />
          </>
        )}
        <p className="text-[10px] font-black text-slate-800 tracking-tight leading-none">{label}</p>
        <div className="flex flex-col gap-0.5 mt-1">
          <p className="text-[11px] font-bold text-slate-800 leading-none">
            {magro || "-"} <span className="text-[9px] text-slate-400 font-medium">kg</span>
          </p>
          <p className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1 py-0.5 rounded leading-none mt-0.5">
            {ideal || "-"}% <span className="text-[8px] font-medium opacity-80">Ideal</span>
          </p>
        </div>
      </div>
    )
  };

  const EtiquetaMasaGrasa = ({ kgField, pctField, label }: { kgField: string, pctField: string, label: string }) => {
    // Soportamos lectura dinámica tanto de React Hook Form como de Estado Manual
    const grasaKg = watch ? watch(kgField) : datosFormulario?.[kgField];
    const grasaPct = watch ? watch(pctField) : datosFormulario?.[pctField];

    return (
      <div className="bg-white/90 border border-rose-100 p-2 rounded-xl shadow-sm text-center backdrop-blur-sm min-w-[100px] relative">
        {register && (
          <>
            <input type="hidden" {...register(kgField)} />
            <input type="hidden" {...register(pctField)} />
          </>
        )}
        <p className="text-[10px] font-black text-slate-800 tracking-tight leading-none">{label}</p>
        <div className="flex flex-col gap-0.5 mt-1">
          <p className="text-[11px] font-bold text-slate-800 leading-none">
            {grasaKg || "-"} <span className="text-[9px] text-slate-400 font-medium">kg</span>
          </p>
          <p className="text-[10px] font-bold text-rose-700 bg-rose-50 px-1 py-0.5 rounded leading-none mt-0.5">
            {grasaPct || "-"}% <span className="text-[8px] font-medium opacity-80">Grasa</span>
          </p>
        </div>
      </div>
    )
  };

  // Helper para que los inputs funcionen sin importar de dónde venga el Modal
  // PASO 1: Sin validación required — ningún campo antropométrico bloquea el submit
  const renderInputProps = (nombre: string) => {
    if (register) {
      return register(nombre);
    }
    return {
      name: nombre,
      value: datosFormulario[nombre] || "",
      onChange: (e: any) => manejarCambio && manejarCambio(nombre, e.target.value)
    };
  };

  // PASO 1: Bandera de modelo avanzado para renderizado condicional
  const esModeloAvanzado = modeloBalanza.toUpperCase().includes('770') || modeloBalanza.toUpperCase().includes('970');

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-right-4 duration-300">

      {/* INDICADOR AUTOMÁTICO DE MODO (Zero-Click) */}
      <div className="flex justify-center w-full mb-6 mt-4">
        {isVirtual ? (
          <span className="px-4 py-2 bg-slate-100 text-slate-600 rounded-full text-sm font-semibold flex items-center gap-2 border border-slate-200 shadow-sm">
            🏠 Medición en Casa (Cinta y Balanza Básica)
          </span>
        ) : (
          <span className="px-4 py-2 bg-emerald-50 text-emerald-800 rounded-full text-sm font-semibold flex items-center gap-2 border border-emerald-200 shadow-sm">
            🏥 Medición Clínica (InBody / Tanita)
          </span>
        )}
      </div>

      {!isVirtual && (
      <div className="bg-emerald-50 border-2 border-dashed border-emerald-200 p-6 rounded-3xl">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-600 rounded-full flex items-center justify-center text-white">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-emerald-950">Inferencia de Composición Corporal</h3>
              <p className="text-sm text-emerald-700 font-medium">Extrae datos del pdf de la {modeloBalanza ? modeloBalanza : 'InBody o Tanita'} con IA.</p>
            </div>
          </div>

          <label className={`w-full sm:w-auto px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer uppercase tracking-wider text-xs ${isUploading ? 'opacity-50 cursor-not-allowed' : ''}`}>
            {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
            {isUploading ? 'Procesando...' : 'Subir Ticket InBody/Tanita'}
            <input type="file" accept="image/jpeg,image/png,application/pdf" onChange={handleUploadBalanza} disabled={isUploading} className="hidden" />
          </label>
        </div>

        {ocrFeedback && (
          <div className={`mb-4 p-4 rounded-xl flex items-center gap-3 font-medium text-sm ${ocrFeedback.type === 'success' ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' : 'bg-rose-100 text-rose-700 border border-rose-200'}`}>
            {ocrFeedback.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
            {ocrFeedback.message}
          </div>
        )}
      </div>
      )}

      <div className="bg-white border border-slate-100 rounded-3xl p-8 shadow-sm">
        <h3 className="text-lg font-black text-slate-950 mb-6 flex items-center gap-2">
          <Target className="w-5 h-5 text-emerald-600" /> Datos Antropométricos Principales
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
          <InputInbody Icon={Scale} label="Peso" {...renderInputProps("peso")} unit="kg" error={errors?.peso} />
          <InputInbody Icon={Ruler} label="Talla" {...renderInputProps("talla")} unit="cm" error={errors?.talla} />
          {!isVirtual && (() => {
            const is770S =  modeloBalanza && modeloBalanza.toUpperCase().includes('770');
            return (
              <InputInbody 
                Icon={Target} 
                label={is770S ? "ÁREA DE GRASA VISCERAL" : "GRASA VISCERAL"} 
                {...renderInputProps("grasa_visceral")} 
                unit={is770S ? "CM²" : "Nivel"} 
                error={errors?.grasa_visceral} 
              />
            );
          })()}
        </div>
      </div>

      {!isVirtual && (
      <div className="bg-white border border-slate-100 rounded-3xl p-8 shadow-sm">
        <h3 className="text-lg font-black text-slate-950 mb-6 flex items-center gap-2">
          <Brain className="w-5 h-5 text-emerald-600" /> Composición Corporal Global
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
          <InputInbody Icon={Target} label="% Grasa Total" {...renderInputProps("porcentaje_grasa_total")} unit="%" error={errors?.porcentaje_grasa_total} />
          <InputInbody Icon={Dumbbell} label="Masa Muscular" {...renderInputProps("porcentaje_musculo")} unit="kg" error={errors?.porcentaje_musculo} />
          <InputInbody Icon={Target} label="Agua Corporal" {...renderInputProps("porcentaje_agua_total")} unit="L" error={errors?.porcentaje_agua_total} />
          <InputInbody Icon={Flame} label="TMB" {...renderInputProps("tasa_metabolica_basal")} unit="kcal" />
          {/* PASO 1: Solo InBody 770 / 970 tienen estos sensores */}
          {esModeloAvanzado && (
            <>
              <InputInbody Icon={Target} label="Ángulo de Fase" {...renderInputProps("anguloFase")} unit="°" error={errors?.anguloFase} />
              <InputInbody Icon={Target} label="Agua Intracelular" {...renderInputProps("aguaIntracelular")} unit="L" error={errors?.aguaIntracelular} />
              <InputInbody Icon={Target} label="Agua Extracelular" {...renderInputProps("aguaExtracelular")} unit="L" error={errors?.aguaExtracelular} />
            </>
          )}
        </div>
      </div>
      )}

      <div className="bg-white border border-slate-100 rounded-3xl p-8 shadow-sm">
        <h3 className="text-lg font-black text-slate-950 mb-6 flex items-center gap-2">
          <Ruler className="w-5 h-5 text-emerald-600" /> Medidas Físicas (Cinta Métrica)
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
          <InputInbody Icon={Ruler} label="Cintura" {...renderInputProps("cinturaCm")} unit="cm" error={errors?.cinturaCm} />
          <InputInbody Icon={Ruler} label="Cadera" {...renderInputProps("caderaCm")} unit="cm" error={errors?.caderaCm} />
          <InputInbody Icon={Ruler} label="Abdomen" {...renderInputProps("abdomenCm")} unit="cm" error={errors?.abdomenCm} />
          <InputInbody Icon={Ruler} label="Cuello" {...renderInputProps("cuelloCm")} unit="cm" error={errors?.cuelloCm} />
          <InputInbody 
            Icon={Ruler} 
            label={esMujer ? 'BUSTO' : 'ESPALDA'} 
            {...renderInputProps("bustoEspaldaCm")} 
            unit="cm" 
            error={errors?.bustoEspaldaCm} 
          />
        </div>
      </div>

      {/* PASO 1: Sección Segmental solo para modelos avanzados (770/970) */}
      {esModeloAvanzado && (
      <div className="bg-slate-50 border border-slate-100 rounded-3xl p-8 space-y-6">
        <h3 className="text-lg font-black text-slate-950 flex items-center gap-2">
          <Dumbbell className="w-5 h-5 text-emerald-600" /> Análisis Segmental Biocomparativo (Músculo vs. Grasa)
        </h3>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Masa Magra */}
          <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm flex flex-col items-center">
            <h4 className="text-sm font-black text-slate-800 uppercase tracking-wider mb-4 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Masa Magra Segmental
            </h4>
            <div className="relative w-[300px] h-[450px]">
              <img src="/grafico_silueta.png" alt="Silueta Masa Magra" className="absolute inset-0 w-full h-full object-contain opacity-80" />

              <div className="absolute top-[40px] left-[-30px]"><EtiquetaMasaMagra kgField="brazoDerKg" pctField="brazoDerPct" label="Brazo Derecho" /></div>
              <div className="absolute top-[40px] right-[-30px]"><EtiquetaMasaMagra kgField="brazoIzqKg" pctField="brazoIzqPct" label="Brazo Izquierdo" /></div>
              <div className="absolute top-[160px] left-[50%] -translate-x-[50%]"><EtiquetaMasaMagra kgField="troncoKg" pctField="troncoPct" label="Tronco" /></div>
              <div className="absolute bottom-[40px] left-[-30px]"><EtiquetaMasaMagra kgField="piernaDerKg" pctField="piernaDerPct" label="Pierna Derecha" /></div>
              <div className="absolute bottom-[40px] right-[-30px]"><EtiquetaMasaMagra kgField="piernaIzqKg" pctField="piernaIzqPct" label="Pierna Izquierda" /></div>
            </div>
          </div>

          {/* Masa Grasa */}
          <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm flex flex-col items-center">
            <h4 className="text-sm font-black text-slate-800 uppercase tracking-wider mb-4 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span> Masa Grasa Segmental
            </h4>
            <div className="relative w-[300px] h-[450px]">
              <img src="/grafico_silueta.png" alt="Silueta Masa Grasa" className="absolute inset-0 w-full h-full object-contain opacity-80" />

              <div className="absolute top-[40px] left-[-30px]"><EtiquetaMasaGrasa kgField="brazoDerGrasaKg" pctField="brazoDerGrasaPct" label="Brazo Derecho" /></div>
              <div className="absolute top-[40px] right-[-30px]"><EtiquetaMasaGrasa kgField="brazoIzqGrasaKg" pctField="brazoIzqGrasaPct" label="Brazo Izquierdo" /></div>
              <div className="absolute top-[160px] left-[50%] -translate-x-[50%]"><EtiquetaMasaGrasa kgField="troncoGrasaKg" pctField="troncoGrasaPct" label="Tronco" /></div>
              <div className="absolute bottom-[40px] left-[-30px]"><EtiquetaMasaGrasa kgField="piernaDerGrasaKg" pctField="piernaDerGrasaPct" label="Pierna Derecha" /></div>
              <div className="absolute bottom-[40px] right-[-30px]"><EtiquetaMasaGrasa kgField="piernaIzqGrasaKg" pctField="piernaIzqGrasaPct" label="Pierna Izquierda" /></div>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-100 rounded-xl p-4 text-center shadow-sm">
          <p className="text-xs text-slate-500 font-medium">
            El sistema de siluetas gemelas permite al nutricionista registrar y contrastar la **Masa Magra (Músculo)** contra la **Masa Grasa** en cada segmento para detectar asimetrías de manera visual.
          </p>
        </div>
      </div>
      )}{/* fin esModeloAvanzado - Segmental */}

    </div>
  );
}

const InputInbody = React.forwardRef(({ Icon, label, unit, error, ...props }: any, ref: any) => (
  <div>
    <label className="block text-xs font-black text-slate-600 uppercase tracking-wide mb-1.5">{label}</label>
    <div className="relative rounded-xl border border-slate-200 bg-slate-50 transition-all focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20">
      <div className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none">
        <Icon className="w-4 h-4 text-emerald-600" />
      </div>
      <input
        type="number"
        step="0.1"
        ref={ref}
        className="w-full bg-transparent p-3.5 pl-10 text-sm font-semibold text-slate-900 focus:outline-none"
        placeholder={`0.0 ${unit}`}
        {...props}
      />
      <span className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-xs font-bold text-slate-400 uppercase tracking-wider">{unit}</span>
    </div>
    {error && <p className="mt-1.5 text-xs font-bold text-rose-600 flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5" /> {error.message || "Valor inválido."}</p>}
  </div>
));
