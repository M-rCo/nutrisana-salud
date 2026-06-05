"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { ChevronRight, ChevronLeft, Save, User, ClipboardList, Activity, MapPin, CheckCircle2, AlertCircle } from "lucide-react";
import { registrarExpedienteAction } from "@/actions/expediente.actions";

// IMPORTACIÓN DE COMPONENTES DE PESTAÑA (Client Components puros)
import TabDatosGenerales from "@/components/ModalTabs/TabDatosGenerales";
import TabAnamnesis from "@/components/ModalTabs/TabAnamnesis";
import TabAntropometria from "@/components/ModalTabs/TabAntropometria";

// Definimos los Steps del Stepper para la Navegación Clínica
const STEPS = [
  { id: 1, title: "Datos Demográficos", icon: <User className="w-5 h-5" /> },
  { id: 2, title: "Anamnesis Nutricional", icon: <ClipboardList className="w-5 h-5" /> },
  { id: 3, title: "Evaluación Biométrica", icon: <Activity className="w-5 h-5" /> },
];

export default function NuevoPacientePage() {
  const router = useRouter();
  const [activeStep, setActiveStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error', message: string } | null>(null);

  // 1. GESTIÓN SUPERIOR DE ESTADO (React Hook Form)
  // Orquestador global para todas las pestañas mutables
  const { 
    register, 
    watch, 
    setValue, 
    handleSubmit, 
    formState: { errors } 
  } = useForm<Record<string, any>>({
    defaultValues: {
      clinic_id: "", // Se llenará con el Select
      device_type: "Manual",
    }
  });

  const clinicIdWatch = watch("clinic_id");

  // 2. RECUBRIMIENTO Y EXTRACCIÓN AL BACKEND (Submit Handler)
  const onSubmit = async (data: Record<string, any>) => {
    setIsSubmitting(true);
    setFeedback(null);

    // a) Segregación de Top-Level Propiedades vs JSONB Dinámico
    const {
      clinic_id, 
      dni, 
      first_name, 
      last_name, 
      birth_date, 
      gender, 
      phone, 
      email,
      device_type, 
      evaluation_date, 
      notes,
      ...rawMetrics // b) Rest Parms: Todo lo que venga de Antropometría o Anamnesis (Excepto lo top-level)
    } = data;

    // Aserción del formato estricto del Action Server
    const payload: Record<string, any> = {
      clinic_id,
      dni,
      first_name,
      last_name,
      birth_date: birth_date || undefined,
      gender: gender as any,
      phone: phone || undefined,
      email: email || undefined,
      device_type: device_type as any,
      evaluation_date: evaluation_date || undefined,
      notes: notes || undefined,
      metrics: rawMetrics // c) Inyección de Objetos Sueltos al esquema OCR/Manual Postgres
    };

    try {
      const response = await registrarExpedienteAction(payload);
      
      if (response.success) {
        setFeedback({ type: 'success', message: 'Historial y Métrica registrados validamente en Supabase.' });
        // d) Deshabilitar todo y redirigir al CRM real hidratado usando el patient_id del backend
        setTimeout(() => {
           router.push(`/paciente/${response.data.patient_id}`);
        }, 1200);
      } else {
        setFeedback({ type: 'error', message: response.error || "Conflicto interno de Base de Datos." });
        setIsSubmitting(false);
      }
    } catch (err: any) {
      console.error(err);
      setFeedback({ type: 'error', message: "Caída de servicio de Red / Server Action crash." });
      setIsSubmitting(false);
    }
  };

  const nextStep = () => setActiveStep(prev => Math.min(prev + 1, STEPS.length));
  const prevStep = () => setActiveStep(prev => Math.max(prev - 1, 1));

  // 3. UI Y RENDERING
  return (
    <div className="min-h-screen bg-slate-50/50 p-6 lg:p-10 font-sans">
      
      {/* WRAPPER DEL FORMULARIO CENTRAL */}
      <div className="max-w-4xl mx-auto">
        
        {/* CABECERA */}
        <div className="mb-8">
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Registro de Expediente</h1>
          <p className="text-slate-500 mt-1 font-medium text-sm">
            Ingesta de nuevo paciente y evaluación antropométrica inicial en base de datos.
          </p>
        </div>

        {/* CONTROLES DE SEDE */}
        <div className="mb-8 bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row gap-4 sm:items-center shadow-sm">
          <div className="flex items-center gap-3 text-emerald-600 bg-emerald-50 px-4 py-2 rounded-xl">
            <MapPin className="w-5 h-5" />
            <span className="text-sm font-bold uppercase tracking-wider">Sede Clínica</span>
          </div>
          <select 
            {...register("clinic_id", { required: true })}
            className={`flex-1 bg-slate-50 border ${errors.clinic_id ? 'border-rose-300 ring-rose-200' : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-500/20'} text-slate-700 text-sm rounded-xl block w-full p-3 font-medium transition-all focus:outline-none focus:ring-2`}
          >
            <option value="">Selecciona la sede de atención...</option>
            {/* HARDCODED EN ESPERA DEL FETCH REAL DE CLINICS SI LO HUBIERA */}
            <option value="uuid-san-borja">Clínica Nutrisana - San Borja</option>
            <option value="uuid-san-miguel">Clínica Nutrisana - San Miguel</option>
            <option value="uuid-los-olivos">Clínica Nutrisana - Los Olivos</option>
          </select>
        </div>

        {/* FEEDBACK STATUS */}
        {feedback && (
          <div className={`mb-8 p-4 rounded-xl flex items-center gap-3 font-medium text-sm ${feedback.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'}`}>
            {feedback.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
            {feedback.message}
          </div>
        )}

        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
          
          {/* STEPPER HORIZONTAL CLINICO */}
          <div className="flex border-b border-slate-100">
            {STEPS.map((step, index) => {
              const isActive = activeStep === step.id;
              const isPast = activeStep > step.id;
              
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setActiveStep(step.id)}
                  className={`flex-1 py-4 px-2 sm:px-6 flex flex-col sm:flex-row items-center sm:gap-3 transition-colors ${
                    isActive 
                      ? "bg-slate-50 border-b-2 border-emerald-500 text-emerald-600" 
                      : isPast
                        ? "text-slate-600 hover:bg-slate-50"
                        : "text-slate-400 hover:bg-slate-50 pointer-events-none opacity-60"
                  }`}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isActive ? 'bg-emerald-100' : isPast ? 'bg-slate-200' : 'bg-slate-100'}`}>
                    {step.icon}
                  </div>
                  <span className={`text-xs mt-2 sm:mt-0 font-bold uppercase tracking-wide text-center sm:text-left ${isActive ? 'text-emerald-700' : ''}`}>
                    {step.title}
                  </span>
                </button>
              )
            })}
          </div>

          {/* RENDERIZADO DEL FORMULARIO Y TABS */}
          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="p-6 lg:p-10 min-h-[400px]">
              
              {/* TAB 1: DATOS PERSONALES */}
              {activeStep === 1 && (
                <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                  {/* Este es el placeholder de TabDatosGenerales */}
                  {/* Si el archivo ya existe y tiene Props base le pasamos RHF */}
                  {/* @ts-ignore */}
                  <TabDatosGenerales register={register} errors={errors} />
                </div>
              )}

              {/* TAB 2: ANAMNESIS */}
              {activeStep === 2 && (
                <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                  {/* @ts-ignore */}
                  <TabAnamnesis register={register} watch={watch} setValue={setValue} errors={errors} />
                </div>
              )}

              {/* TAB 3: ANTROPOMETRÍA CON OCR */}
              {activeStep === 3 && (
                <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                  <TabAntropometria 
                    register={register} 
                    watch={watch} 
                    setValue={setValue} 
                    formData={watch()} 
                    sedeActual={watch()?.clinic_id || watch()?.local || watch()?.tipo_consulta || ""}
                  />
                  <div className="mt-8 pt-6 border-t border-slate-100">
                    <p className="text-xs text-slate-400 font-medium">
                      * Todos los datos extraídos de la bioimpedancia (OCR) se empaquetarán en el JSONB de rendimiento y serán procesados por el motor de Dietas MINSA.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* BOTONERA (Footer Nav) */}
            <div className="bg-slate-50 p-6 flex flex-col-reverse sm:flex-row items-center justify-between gap-4 border-t border-slate-100">
              
              <button
                type="button"
                onClick={prevStep}
                disabled={activeStep === 1 || isSubmitting}
                className="w-full sm:w-auto px-6 py-3 font-bold text-sm text-slate-500 hover:text-slate-700 disabled:opacity-30 flex items-center justify-center gap-2 transition-colors uppercase tracking-wider"
              >
                <ChevronLeft className="w-4 h-4" /> Atrás
              </button>

              {activeStep < STEPS.length ? (
                <button
                  type="button"
                  onClick={nextStep}
                  className="w-full sm:w-auto px-8 py-3 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 uppercase tracking-wider text-xs"
                >
                  Continuar <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={isSubmitting || !clinicIdWatch}
                  className={`w-full sm:w-auto px-8 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/30 transition-all flex items-center justify-center gap-2 uppercase tracking-wider text-xs ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {isSubmitting ? (
                    <span className="animate-pulse flex items-center gap-2">
                       Guardando Expediente...
                    </span>
                  ) : (
                    <>
                      <Save className="w-4 h-4" /> Finalizar Registro
                    </>
                  )}
                </button>
              )}
            </div>
          </form>
        </div>
        
      </div>
    </div>
  );
}
