"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Paciente } from "../types";
import { crearPaciente, actualizarPaciente } from "@/actions/paciente.actions";
import { subirDocumentoClinicoAction } from "@/actions/ocr.actions";
import { Normalizer } from "@/utils/textNormalizer";

// Importando los Sub-Módulos
import TabDatosGenerales from "./ModalTabs/TabDatosGenerales";
import TabAnamnesis, { CATEGORIAS_ALIMENTOS } from "./ModalTabs/TabAnamnesis";
import TabAntropometria from "./ModalTabs/TabAntropometria";

const inputsOtrosIniciales = Object.keys(CATEGORIAS_ALIMENTOS).reduce((acc, cat) => {
  acc[cat] = "";
  return acc;
}, {} as Record<string, string>);

const inputsOtrosAversionesIniciales = Object.keys(CATEGORIAS_ALIMENTOS).reduce((acc, cat) => {
  acc[cat] = "";
  return acc;
}, {} as Record<string, string>);

interface ModalNuevoPacienteProps {
  pacienteAEditar?: Paciente;
  onCerrar: () => void;
  onGuardadoExitoso: (nuevoPaciente: Paciente) => void;
}

export default function ModalNuevoPaciente({ pacienteAEditar, onCerrar, onGuardadoExitoso }: ModalNuevoPacienteProps) {
  const router = useRouter();
  const [paso, setPaso] = useState<1 | 2 | 3>(1);
  const [guardando, setGuardando] = useState(false);
  const [errorServidor, setErrorServidor] = useState<string | null>(null);


  // === REACT HOOK FORM INITIALIZATION ===
  const { register, handleSubmit, watch, setValue, getValues, reset, trigger, formState: { errors } } = useForm({
    defaultValues: {
      nombre: "",
      email: "",
      edad: "",
      nutricionista_asignado: "Lic. Margarita",
      estado: "Activo",
      dni: "",
      celular: "",
      sexo: "Masculino",
      fecha_nacimiento: "",
      tipo_consulta: "Presencial",
      local: "San Borja",
      objetivo_consulta: "Pérdida de Peso",
      actividad_fisica: "Sedentario",
      horas_sueno: "6-8 horas",
      consumo_agua: "1-2 Litros",
      tabaco: "No",
      alcohol: "No",
      estadoHormonal: "No registrado",
      condiciones_medicas: "",
      farmacos: "",
      suplementos: "",
      alergias: "",
      ritmo_digestivo: "Normal (1-2 veces al día)",
      sintomas_gastrointestinales: [] as string[],
      patron_ansiedad: "Controlada / Sin ansiedad",
      nivel_estres: "",
      frecuencia_comidas: "3 comidas al día",
      comidas_libres_antojos: "1 a 2 veces por semana",
      anticonceptivos: "No usa",
      tipo_anticonceptivo: "",
      platos_preferidos: [] as string[],
      platos_odiados: [] as string[],
      recordatorio_24h_ayunas: "",
      recordatorio_24h_desayuno: "",
      recordatorio_24h_media_manana: "",
      recordatorio_24h_almuerzo: "",
      recordatorio_24h_media_tarde: "",
      recordatorio_24h_cena: "",
      horaAyunas: "",
      horaDesayuno: "",
      horaMediaManana: "",
      horaAlmuerzo: "",
      horaMediaTarde: "",
      horaCena: "",
      observaciones_nutricionista: "",
      alimentos_frecuentes: [] as string[],
      otros_alimentos_por_categoria: inputsOtrosIniciales,
      aversiones: [] as string[],
      otras_aversiones_por_categoria: inputsOtrosAversionesIniciales,
      alimentosTrampa: [] as string[],
      actividadesEspecificas: [] as string[],
      entornoEntrenamiento: "No especificado",
      fecha_evaluacion: new Date().toISOString().split('T')[0],
      modalidad_evaluacion: "Presencial",
      estatura_cm: "",
      peso_kg: "",
      cinturaCm: "",
      caderaCm: "",
      abdomenCm: "",
      cuelloCm: "",
      bustoEspaldaCm: "",
      porcentaje_grasa_total: "",
      porcentaje_musculo: "",
      porcentaje_agua_total: "",
      tasa_metabolica_basal: "",
      grasa_visceral: "",
      inbody_agua_total: "",
      masaTroncoKg: "",
      masaBrazoDerechoKg: "",
      masaBrazoIzquierdoKg: "",
      masaPiernaDerechaKg: "",
      masaPiernaIzquierdaKg: "",
      tanita_masa_osea: "",
      tanita_edad_metabolica: "",
      tanita_complexion: "",
      tanita_segmental_tronco_magra: "",
      tanita_segmental_tronco_grasa: "",
      tanita_segmental_brazo_der_magra: "",
      tanita_segmental_brazo_der_grasa: "",
      tanita_segmental_brazo_izq_magra: "",
      tanita_segmental_brazo_izq_grasa: "",
      tanita_segmental_pierna_der_magra: "",
      tanita_segmental_pierna_der_grasa: "",
      tanita_segmental_pierna_izq_magra: "",
      tanita_segmental_pierna_izq_grasa: "",
      virtual_circ_brazo: "",
      virtual_circ_pierna: "",
      virtual_fotos_progreso: [] as string[],
      modeloBalanza: "",
      anguloFase: "",
      aguaIntracelular: "",
      aguaExtracelular: "",
      brazoDerKg: "",
      brazoDerPct: "",
      brazoIzqKg: "",
      brazoIzqPct: "",
      troncoKg: "",
      troncoPct: "",
      piernaDerKg: "",
      piernaDerPct: "",
      piernaIzqKg: "",
      piernaIzqPct: "",
      brazoDerGrasaKg: "",
      brazoDerGrasaPct: "",
      brazoIzqGrasaKg: "",
      brazoIzqGrasaPct: "",
      troncoGrasaKg: "",
      troncoGrasaPct: "",
      piernaDerGrasaKg: "",
      piernaDerGrasaPct: "",
      piernaIzqGrasaKg: "",
      piernaIzqGrasaPct: "",
      peso: "", // Campos OCR
      talla: "", // Campos OCR
      analisis_segmental: {}, // Campos OCR
      planAdquirido: ""
    }
  });

  const formValues = watch();

  useEffect(() => {
    if (pacienteAEditar) {
      const anamnesis = (pacienteAEditar as any).anamnesis || {};
      const evolucion = (pacienteAEditar as any).citas?.[0]?.evolucion || {};

      const parseToArray = (val: any) => typeof val === 'string' ? val.split(',').map((s: string) => s.trim()).filter(Boolean) : (Array.isArray(val) ? val : []);

      reset({
        nombre: pacienteAEditar.nombre || "",
        email: pacienteAEditar.email || "",
        edad: pacienteAEditar.edad?.toString() || "",
        nutricionista_asignado: pacienteAEditar.nutricionista_asignado || "Lic. Margarita",
        estado: pacienteAEditar.estado || "Activo",
        dni: pacienteAEditar.dni || "",
        celular: pacienteAEditar.telefono || "",
        sexo: pacienteAEditar.sexo || "Masculino",
        fecha_nacimiento: pacienteAEditar.fechaNacimiento ? new Date(pacienteAEditar.fechaNacimiento).toISOString().split('T')[0] : "",
        tipo_consulta: pacienteAEditar.sedePrimaria === "VIRTUAL" ? "Virtual" : "Presencial",
        local: pacienteAEditar.sedePrimaria === "SAN_BORJA" ? "San Borja" : (pacienteAEditar.sedePrimaria === "SAN_MIGUEL" ? "San Miguel" : "Los Olivos"),
        objetivo_consulta: anamnesis.objetivo || "Pérdida de Peso",
        actividad_fisica: anamnesis.nivelActividad || "Sedentario",
        horas_sueno: anamnesis.descansoSueno || "6-8 horas",
        consumo_agua: anamnesis.hidratacionDiaria || "1-2 Litros",
        tabaco: anamnesis.consumoTabaco || "No",
        alcohol: anamnesis.consumoAlcohol || "No",
        estadoHormonal: anamnesis.estadoHormonal || "No registrado",
        condiciones_medicas: anamnesis.condiciones?.length > 0 ? anamnesis.condiciones.join(', ') : "No",
        farmacos: anamnesis.farmacos || "No",
        suplementos: anamnesis.suplementos || "No",
        alergias: anamnesis.alergias?.length > 0 ? anamnesis.alergias.join(', ') : "No",
        ritmo_digestivo: anamnesis.ritmoDigestivo || "Normal (1-2 veces al día)",
        sintomas_gastrointestinales: parseToArray(anamnesis.sintomasGastro),
        patron_ansiedad: anamnesis.patronAnsiedad || "Controlada / Sin ansiedad",
        nivel_estres: anamnesis.nivelEstres || "",
        frecuencia_comidas: anamnesis.frecuenciaComidas || "3 comidas al día",
        comidas_libres_antojos: anamnesis.alimentosTrampa || anamnesis.comidasTrampa || "1 a 2 veces por semana",
        anticonceptivos: anamnesis.usoAnticonceptivos ? (anamnesis.usoAnticonceptivos.includes(" - ") ? anamnesis.usoAnticonceptivos.split(" - ")[0] : anamnesis.usoAnticonceptivos) : "No usa",
        tipo_anticonceptivo: anamnesis.usoAnticonceptivos && anamnesis.usoAnticonceptivos.includes(" - ") ? anamnesis.usoAnticonceptivos.split(" - ")[1] : "",
        platos_preferidos: parseToArray(anamnesis.alimentosFav),
        platos_odiados: parseToArray(anamnesis.platos_odiados),
        recordatorio_24h_ayunas: anamnesis.textoAyunas || "",
        recordatorio_24h_desayuno: anamnesis.textoDesayuno || anamnesis.recordatorio_24h_desayuno || "",
        recordatorio_24h_media_manana: anamnesis.textoMediaManana || anamnesis.recordatorio_24h_snacks || "",
        recordatorio_24h_almuerzo: anamnesis.textoAlmuerzo || anamnesis.recordatorio_24h_almuerzo || "",
        recordatorio_24h_media_tarde: anamnesis.textoMediaTarde || "",
        recordatorio_24h_cena: anamnesis.textoCena || anamnesis.recordatorio_24h_cena || "",
        horaAyunas: anamnesis.horaAyunas || "",
        horaDesayuno: anamnesis.horaDesayuno || "",
        horaMediaManana: anamnesis.horaMediaManana || "",
        horaAlmuerzo: anamnesis.horaAlmuerzo || "",
        horaMediaTarde: anamnesis.horaMediaTarde || "",
        horaCena: anamnesis.horaCena || "",
        observaciones_nutricionista: anamnesis.observaciones || "",
        alimentos_frecuentes: parseToArray(anamnesis.alimentosFav),
        alimentosTrampa: parseToArray(anamnesis.alimentosTrampa),
        actividadesEspecificas: parseToArray(anamnesis.actividadesEspecificas),
        entornoEntrenamiento: anamnesis.entornoEntrenamiento || "No especificado",
        otros_alimentos_por_categoria: inputsOtrosIniciales,
        aversiones: parseToArray(anamnesis.aversiones),
        otras_aversiones_por_categoria: inputsOtrosAversionesIniciales,
        fecha_evaluacion: (pacienteAEditar as any).citas?.[0]?.fechaHora ? new Date((pacienteAEditar as any).citas[0].fechaHora).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        modalidad_evaluacion: "Presencial",
        estatura_cm: ((pacienteAEditar as any).tallaCm)?.toString() || "",
        peso_kg: evolucion.pesoKg?.toString() || "",
        cinturaCm: evolucion.cinturaCm?.toString() || "",
        caderaCm: evolucion.caderaCm?.toString() || "",
        porcentaje_grasa_total: evolucion.porcentajeGrasa?.toString() || "",
        porcentaje_musculo: evolucion.masaMuscularKg?.toString() || "",
        porcentaje_agua_total: evolucion.porcentajeAgua?.toString() || "",
        tasa_metabolica_basal: evolucion.tmbCalculada?.toString() || "",
        grasa_visceral: evolucion.grasaVisceral?.toString() || "",
        abdomenCm: evolucion.abdomenCm?.toString() || "",
        cuelloCm: evolucion.cuelloCm?.toString() || "",
        bustoEspaldaCm: evolucion.bustoEspaldaCm?.toString() || "",
        inbody_agua_total: evolucion.porcentajeAgua?.toString() || "",
        masaTroncoKg: evolucion.masaTroncoKg?.toString() || "",
        masaBrazoDerechoKg: evolucion.masaBrazoDerechoKg?.toString() || "",
        masaBrazoIzquierdoKg: evolucion.masaBrazoIzquierdoKg?.toString() || "",
        masaPiernaDerechaKg: evolucion.masaPiernaDerechaKg?.toString() || "",
        masaPiernaIzquierdaKg: evolucion.masaPiernaIzquierdaKg?.toString() || "",
        tanita_masa_osea: "",
        tanita_edad_metabolica: evolucion.edadMetabolica?.toString() || "",
        tanita_complexion: "",
        tanita_segmental_tronco_magra: evolucion.masaTroncoKg?.toString() || "",
        tanita_segmental_tronco_grasa: evolucion.grasaTronco?.toString() || "",
        tanita_segmental_brazo_der_magra: evolucion.masaBrazoDerechoKg?.toString() || "",
        tanita_segmental_brazo_der_grasa: evolucion.grasaBrazoDerecho?.toString() || "",
        tanita_segmental_brazo_izq_magra: evolucion.masaBrazoIzquierdoKg?.toString() || "",
        tanita_segmental_brazo_izq_grasa: evolucion.grasaBrazoIzquierdo?.toString() || "",
        tanita_segmental_pierna_der_magra: evolucion.masaPiernaDerechaKg?.toString() || "",
        tanita_segmental_pierna_der_grasa: evolucion.grasaPiernaDerecha?.toString() || "",
        tanita_segmental_pierna_izq_magra: evolucion.masaPiernaIzquierdaKg?.toString() || "",
        tanita_segmental_pierna_izq_grasa: evolucion.grasaPiernaIzquierda?.toString() || "",
        virtual_circ_brazo: "",
        virtual_circ_pierna: "",
        virtual_fotos_progreso: [],
        modeloBalanza: evolucion.modeloBalanza || "",
        anguloFase: evolucion.anguloFase?.toString() || "",
        aguaIntracelular: evolucion.aguaIntracelular?.toString() || "",
        aguaExtracelular: evolucion.aguaExtracelular?.toString() || "",
        brazoDerKg: evolucion.brazoDerKg?.toString() || "",
        brazoDerPct: evolucion.brazoDerPct?.toString() || "",
        brazoIzqKg: evolucion.brazoIzqKg?.toString() || "",
        brazoIzqPct: evolucion.brazoIzqPct?.toString() || "",
        troncoKg: evolucion.troncoKg?.toString() || "",
        troncoPct: evolucion.troncoPct?.toString() || "",
        piernaDerKg: evolucion.piernaDerKg?.toString() || "",
        piernaDerPct: evolucion.piernaDerPct?.toString() || "",
        piernaIzqKg: evolucion.piernaIzqKg?.toString() || "",
        piernaIzqPct: evolucion.piernaIzqPct?.toString() || "",
        brazoDerGrasaKg: evolucion.brazoDerGrasaKg?.toString() || "",
        brazoDerGrasaPct: evolucion.brazoDerGrasaPct?.toString() || "",
        brazoIzqGrasaKg: evolucion.brazoIzqGrasaKg?.toString() || "",
        brazoIzqGrasaPct: evolucion.brazoIzqGrasaPct?.toString() || "",
        troncoGrasaKg: evolucion.troncoGrasaKg?.toString() || "",
        troncoGrasaPct: evolucion.troncoGrasaPct?.toString() || "",
        piernaDerGrasaKg: evolucion.piernaDerGrasaKg?.toString() || "",
        piernaDerGrasaPct: evolucion.piernaDerGrasaPct?.toString() || "",
        piernaIzqGrasaKg: evolucion.piernaIzqGrasaKg?.toString() || "",
        piernaIzqGrasaPct: evolucion.piernaIzqGrasaPct?.toString() || "",
        peso: evolucion.pesoKg?.toString() || "",
        talla: ((pacienteAEditar as any).tallaCm)?.toString() || "",
        analisis_segmental: {},
        planAdquirido: (pacienteAEditar as any).planAdquirido || ""
      });
    }
  }, [pacienteAEditar, inputsOtrosIniciales, inputsOtrosAversionesIniciales, reset]);

  const watchFechaNac = watch("fecha_nacimiento");
  useEffect(() => {
    if (watchFechaNac) {
      const hoy = new Date();
      const fn = new Date(watchFechaNac);
      let edadCalc = hoy.getFullYear() - fn.getFullYear();
      const m = hoy.getMonth() - fn.getMonth();
      if (m < 0 || (m === 0 && hoy.getDate() < fn.getDate())) {
        edadCalc--;
      }
      setValue("edad", edadCalc.toString(), { shouldValidate: true });
    }
  }, [watchFechaNac, setValue]);

  // FIX: Forzar mapeo al RHF con trigger para evitar falsos positivos de "campo vacío"
  const manejarCambioHook = (campo: string, valor: any) => {
    setValue(campo as any, valor, { shouldValidate: true, shouldDirty: true, shouldTouch: true });

    // Si el OCR nos inyecta 'talla', lo replicamos a 'estatura_cm' que es el campo que exige el Submit
    if (campo === "talla") {
      setValue("estatura_cm", valor, { shouldValidate: true });
      trigger("estatura_cm");
    }
    // Si el OCR nos inyecta 'peso', lo replicamos a 'peso_kg'
    if (campo === "peso") {
      setValue("peso_kg", valor, { shouldValidate: true });
      trigger("peso_kg");
    }
  };

  const manejarOtroAlimento = (categoria: string, valor: string) => {
    const prev = getValues("otros_alimentos_por_categoria") || {};
    setValue("otros_alimentos_por_categoria", { ...prev, [categoria]: valor });
  };

  const alternarAlimento = (alimento: string) => {
    const prev = getValues("alimentos_frecuentes") || [];
    if (prev.includes(alimento)) {
      setValue("alimentos_frecuentes", prev.filter(a => a !== alimento));
    } else {
      setValue("alimentos_frecuentes", [...prev, alimento]);
    }
  };

  const manejarOtroAversion = (categoria: string, valor: string) => {
    const prev = getValues("otras_aversiones_por_categoria") || {};
    setValue("otras_aversiones_por_categoria", { ...prev, [categoria]: valor });
  };

  const alternarAversion = (alimento: string) => {
    const prev = getValues("aversiones") || [];
    if (prev.includes(alimento)) {
      setValue("aversiones", prev.filter(a => a !== alimento));
    } else {
      setValue("aversiones", [...prev, alimento]);
    }
  };

  const avanzarPaso = () => {
    setErrorServidor(null);
    const actual = getValues();
    if (paso === 1) {
      if (!actual.nombre || !actual.fecha_nacimiento) {
        setErrorServidor("Por favor completa los campos obligatorios del Paso 1 (Nombre Completo y Fecha de Nacimiento).");
        return;
      }
      if (actual.tipo_consulta !== "Virtual" && !actual.local) {
        setErrorServidor("Por favor selecciona el Local / Sede Atendida.");
        return;
      }
    }

    if (paso === 3) {
      if (!actual.estatura_cm && !actual.talla) {
        setErrorServidor("La Talla (Estatura) es obligatoria para el cálculo de la TMB e IMC.");
        return;
      }
    }
    setPaso((p) => (p === 3 ? 3 : (p + 1) as 1 | 2 | 3));
  };

  const retrocederPaso = () => {
    setPaso((p) => (p === 1 ? 1 : (p - 1) as 1 | 2 | 3));
  };

  const manejarSubmit = async (dataOriginal: any) => {
    if (paso !== 3) return;

    // ── Intercepción y Normalización de Datos ──
    const data = {
      ...dataOriginal,
      nombre: Normalizer.titleCase(dataOriginal.nombre),
      email: Normalizer.emailFormat(dataOriginal.email),
      dni: Normalizer.idFormat(dataOriginal.dni),
      celular: dataOriginal.celular?.trim(),
      local: Normalizer.titleCase(dataOriginal.local),
      objetivo_consulta: Normalizer.sentenceCase(dataOriginal.objetivo_consulta),
      condiciones_medicas: Normalizer.sentenceCase(dataOriginal.condiciones_medicas),
      observaciones_nutricionista: Normalizer.sentenceCase(dataOriginal.observaciones_nutricionista),
    };

    // FIX: Lee de estatura_cm o de talla si vino del OCR
    const valueTalla = parseFloat(data.estatura_cm) || parseFloat(data.talla);
    if (!valueTalla || isNaN(valueTalla) || valueTalla <= 0) {
      setErrorServidor("La talla es un dato médico obligatorio.");
      return;
    }

    // FIX: Lee de peso_kg o de peso si vino del OCR
    const valuePeso = parseFloat(data.peso_kg) || parseFloat(data.peso);

    setErrorServidor(null); // Limpiar error previo antes de cada intento
    setGuardando(true);

    let sedeEnum: "SAN_BORJA" | "SAN_MIGUEL" | "LOS_OLIVOS" | "VIRTUAL" = "VIRTUAL";
    if (data.local === "San Borja") sedeEnum = "SAN_BORJA";
    if (data.local === "San Miguel") sedeEnum = "SAN_MIGUEL";
    if (data.local === "Los Olivos") sedeEnum = "LOS_OLIVOS";
    if (data.tipo_consulta === "Virtual") sedeEnum = "VIRTUAL";

    const mapCorreosNutris: Record<string, string> = {
      "Lic. Margarita": "margarita@email.com",
      "Lic. Flor": "flor@email.com",
      "Lic. Ximena": "ximena@email.com",
      "Lic. Jessica": "jessica@email.com",
    };
    const emailNutriSelect = mapCorreosNutris[data.nutricionista_asignado] || "margarita@email.com";
    const nombreNutriSelect = data.nutricionista_asignado || "Lic. Margarita";

    const payloadParaPrisma = {
      nombre: data.nombre,
      dni: data.dni || undefined,
      email: data.email || undefined,
      telefono: data.celular || undefined,
      fechaNacimiento: new Date(`${data.fecha_nacimiento}T12:00:00Z`).toISOString(),
      sexo: data.sexo,
      tallaCm: valueTalla,
      sedePrimaria: sedeEnum,
      planAdquirido: data.planAdquirido && data.planAdquirido !== "" ? data.planAdquirido : null,
      nutricionista: {
        connectOrCreate: {
          where: { email: emailNutriSelect },
          create: { email: emailNutriSelect, nombre: nombreNutriSelect, rol: "NUTRICIONISTA" }
        }
      },
      anamnesis: {
        create: {
          objetivo: data.objetivo_consulta,
          nivelActividad: data.actividad_fisica || "Sedentario",
          descansoSueno: data.horas_sueno,
          hidratacionDiaria: data.consumo_agua,
          comidasTrampa: data.comidas_libres_antojos,
          consumoTabaco: data.tabaco,
          consumoAlcohol: data.alcohol,
          estadoHormonal: data.estadoHormonal !== "No registrado" ? data.estadoHormonal : null,
          condiciones: data.condiciones_medicas && data.condiciones_medicas !== "No" ? [data.condiciones_medicas] : [],
          farmacos: data.farmacos !== "No" ? data.farmacos : null,
          suplementos: data.suplementos !== "No" ? data.suplementos : null,
          alergias: data.alergias && data.alergias !== "No" ? [data.alergias] : [],
          ritmoDigestivo: data.ritmo_digestivo,
          sintomasGastro: data.sintomas_gastrointestinales || [],
          patronAnsiedad: data.patron_ansiedad,
          nivelEstres: data.nivel_estres || null,
          frecuenciaComidas: data.frecuencia_comidas,
          // PASO 3: Consolidar checks de UI (alimentos_frecuentes) + tags de texto (platos_preferidos), sin duplicados
          alimentosFav: [...new Set([...(data.alimentos_frecuentes || []), ...(data.platos_preferidos || [])])],
          alimentosTrampa: data.alimentosTrampa || [],
          actividadesEspecificas: data.actividadesEspecificas || [],
          entornoEntrenamiento: data.entornoEntrenamiento !== "No especificado" ? data.entornoEntrenamiento : null,
          horaAyunas: data.horaAyunas || null,
          horaDesayuno: data.horaDesayuno || null,
          horaMediaManana: data.horaMediaManana || null,
          horaAlmuerzo: data.horaAlmuerzo || null,
          horaMediaTarde: data.horaMediaTarde || null,
          horaCena: data.horaCena || null,
          usoAnticonceptivos: data.anticonceptivos && data.anticonceptivos !== "No usa" ? (data.tipo_anticonceptivo ? `${data.anticonceptivos} - ${data.tipo_anticonceptivo}` : data.anticonceptivos) : null,
          aversiones: [...new Set([...(data.aversiones || []), ...(data.platos_odiados || [])])],
          textoAyunas: data.recordatorio_24h_ayunas,
          textoDesayuno: data.recordatorio_24h_desayuno,
          textoMediaManana: data.recordatorio_24h_media_manana,
          textoAlmuerzo: data.recordatorio_24h_almuerzo,
          textoMediaTarde: data.recordatorio_24h_media_tarde,
          textoCena: data.recordatorio_24h_cena,
          observaciones: data.observaciones_nutricionista,
        }
      },
      citas: {
        create: {
          nutricionista: {
            connectOrCreate: {
              where: { email: emailNutriSelect },
              create: { email: emailNutriSelect, nombre: nombreNutriSelect, rol: "NUTRICIONISTA" }
            }
          },
          sede: sedeEnum,
          tipoCita: "PRIMERA VEZ",
          estado: "COMPLETADA",
          fechaHora: new Date(data.fecha_evaluacion ? `${data.fecha_evaluacion}T12:00:00Z` : new Date().toISOString()),
          evolucion: {
            create: {
              pesoKg: data.peso_kg || data.peso || 0,
              porcentajeGrasa: data.porcentaje_grasa_total,
              masaMuscularKg: data.porcentaje_musculo,
              grasaVisceral: data.grasa_visceral,
              porcentajeAgua: data.porcentaje_agua_total,
              edadMetabolica: data.tanita_edad_metabolica,
              tmbCalculada: data.tasa_metabolica_basal,
              cinturaCm: data.cinturaCm !== "" ? data.cinturaCm : undefined,
              caderaCm: data.caderaCm !== "" ? data.caderaCm : undefined,
              abdomenCm: data.abdomenCm !== "" ? data.abdomenCm : undefined,
              cuelloCm: data.cuelloCm !== "" ? data.cuelloCm : undefined,
              bustoEspaldaCm: data.bustoEspaldaCm !== "" ? data.bustoEspaldaCm : undefined,

              // Segmentos Planos
              brazoDerKg: data.brazoDerKg,
              brazoDerPct: data.brazoDerPct,
              brazoIzqKg: data.brazoIzqKg,
              brazoIzqPct: data.brazoIzqPct,
              troncoKg: data.troncoKg,
              troncoPct: data.troncoPct,
              piernaDerKg: data.piernaDerKg,
              piernaDerPct: data.piernaDerPct,
              piernaIzqKg: data.piernaIzqKg,
              piernaIzqPct: data.piernaIzqPct,
              
              // Segmentos Grasa
              brazoDerGrasaKg: data.brazoDerGrasaKg,
              brazoDerGrasaPct: data.brazoDerGrasaPct,
              brazoIzqGrasaKg: data.brazoIzqGrasaKg,
              brazoIzqGrasaPct: data.brazoIzqGrasaPct,
              troncoGrasaKg: data.troncoGrasaKg,
              troncoGrasaPct: data.troncoGrasaPct,
              piernaDerGrasaKg: data.piernaDerGrasaKg,
              piernaDerGrasaPct: data.piernaDerGrasaPct,
              piernaIzqGrasaKg: data.piernaIzqGrasaKg,
              piernaIzqGrasaPct: data.piernaIzqGrasaPct,
              
              modeloBalanza: data.modeloBalanza || undefined,
              anguloFase: data.anguloFase,
              aguaIntracelular: data.aguaIntracelular,
              aguaExtracelular: data.aguaExtracelular || undefined
            }
          }
        }
      }
    };

    try {
      let actionRes;
      if (pacienteAEditar?.id) {
        const citaMasReciente = pacienteAEditar.citas?.[0] || null;
        const payloadUpdate: any = {
          dni: payloadParaPrisma.dni,
          nombre: payloadParaPrisma.nombre,
          email: payloadParaPrisma.email,
          telefono: payloadParaPrisma.telefono,
          fechaNacimiento: payloadParaPrisma.fechaNacimiento,
          sexo: payloadParaPrisma.sexo,
          tallaCm: payloadParaPrisma.tallaCm,
          sedePrimaria: payloadParaPrisma.sedePrimaria,
          planAdquirido: payloadParaPrisma.planAdquirido,
          nutricionista: payloadParaPrisma.nutricionista,
          anamnesis: payloadParaPrisma.anamnesis.create
        };

        if (citaMasReciente && payloadParaPrisma.citas?.create?.evolucion?.create) {
          payloadUpdate.citas = { 
            update: { 
              where: { id: citaMasReciente.id },
              data: {
                fechaHora: payloadParaPrisma.citas.create.fechaHora,
                sede: payloadParaPrisma.citas.create.sede
              }
            } 
          };
          payloadUpdate.evolucion = payloadParaPrisma.citas.create.evolucion.create;
        }

        console.log("🚀 ENVIANDO AL BACKEND (UPDATE):", payloadUpdate);
        actionRes = await actualizarPaciente(pacienteAEditar.id, payloadUpdate);
      } else {
        actionRes = await crearPaciente(payloadParaPrisma as any);
      }

      if (!actionRes.success) {
        setErrorServidor(actionRes.error || "Ocurrió un error inesperado al guardar.");
        return;
      }

      // Misión 4: Si acabamos de crear un nuevo paciente y hay un archivo OCR pendiente, subirlo
      if (actionRes.data && !pacienteAEditar) {
         const nuevoPacienteId = (actionRes.data as any).id;
         const archivoPendiente = getValues("archivoOcrPendiente" as any);
         const fechaExamenOcr = getValues("fecha_examen_ocr" as any);
         
         if (archivoPendiente && nuevoPacienteId) {
            const formDataDoc = new FormData();
            formDataDoc.append("file", archivoPendiente);
            formDataDoc.append("pacienteId", nuevoPacienteId);
            if (fechaExamenOcr) formDataDoc.append("fecha_examen", fechaExamenOcr);
            
            const uploadRes = await subirDocumentoClinicoAction(formDataDoc);
            if (!uploadRes.success) {
               console.error("Warning: Se creó el paciente pero el PDF no se pudo archivar:", uploadRes.error);
            }
         }
      }

      if (actionRes.data) {
        onGuardadoExitoso(actionRes.data as any);
        onCerrar();
        router.refresh();
      }
    } catch (error: any) {
      console.error("Excepción en flujo de guardado:", error);
      setErrorServidor(error?.message || "Error de red. Verifica tu conexión e intenta de nuevo.");
      return;
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in duration-200 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[95vh] flex flex-col overflow-hidden border border-slate-200">

        {/* CABECERA */}
        <div className="bg-emerald-600 p-5 text-white flex justify-between items-center shrink-0">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              <span className="text-2xl">{pacienteAEditar ? "✏️" : "📝"}</span>
              {pacienteAEditar ? "Editar Expediente Clínico" : "Nuevo Expediente Clínico Completo"}
            </h2>
            <p className="text-emerald-100 text-sm mt-1 opacity-90">Paso {paso} de 3</p>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            className="text-white hover:bg-emerald-500 rounded-full w-8 h-8 flex items-center justify-center font-bold text-xl transition"
          >
            ✕
          </button>
        </div>

        {/* NAVEGACIÓN DE WIZARD */}
        <div className="flex bg-slate-50 border-b border-slate-200 px-6 shrink-0 pt-2 relative">
          <div
            className="absolute bottom-0 left-0 h-1 bg-emerald-500 transition-all duration-300"
            style={{ width: `${(paso / 3) * 100}%` }}
          />
          <div className={`px-4 py-3 font-bold text-sm border-b-2 transition-colors ${paso === 1 ? "border-emerald-500 text-emerald-700" : "border-transparent text-slate-400"}`}>
            1. Datos Generales
          </div>
          <div className={`px-4 py-3 font-bold text-sm border-b-2 transition-colors ${paso === 2 ? "border-emerald-500 text-emerald-700" : "border-transparent text-slate-400"}`}>
            2. Anamnesis y Hábitos
          </div>
          <div className={`px-4 py-3 font-bold text-sm border-b-2 transition-colors ${paso === 3 ? "border-emerald-500 text-emerald-700" : "border-transparent text-slate-400"}`}>
            3. Antropometría
          </div>
        </div>

        {/* CONTENIDO DEL FORMULARIO WRAPPEADO CON <form> DE RHF */}
        <form onSubmit={(e) => e.preventDefault()} onKeyDown={(e) => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'TEXTAREA') e.preventDefault(); }} className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-6 bg-white custom-scrollbar">
            {paso === 1 && (
              <TabDatosGenerales
                register={register}
                watch={watch}
                setValue={setValue}
                errors={errors}
                datosFormulario={formValues}
                manejarCambio={manejarCambioHook}
              />
            )}

            {paso === 2 && (
              <TabAnamnesis
                register={register}
                watch={watch}
                setValue={setValue}
                datosFormulario={formValues}
                manejarCambio={manejarCambioHook}
                manejarOtroAlimento={manejarOtroAlimento}
                alternarAlimento={alternarAlimento}
                manejarOtroAversion={manejarOtroAversion}
                alternarAversion={alternarAversion}
              />
            )}

            {paso === 3 && (
              <TabAntropometria
                register={register}
                watch={watch}
                setValue={setValue}
                formData={formValues}
                paciente={pacienteAEditar}
                sedeActual={formValues?.local || formValues?.tipo_consulta || (pacienteAEditar as any)?.local || (pacienteAEditar as any)?.tipo_consulta || ""}
                manejarCambio={manejarCambioHook}
              />
            )}
          </div>

          {/* FOOTER - ACCIONES (MODO WIZARD) */}
          <div className="bg-slate-50 border-t border-slate-200 p-4 shrink-0 mt-auto">
            {/* Banner de error premium — solo visible cuando el servidor retorna un error */}
            {errorServidor && (
              <div className="w-full bg-rose-50 text-rose-600 px-4 py-3 rounded-xl mb-4 text-sm font-medium border border-rose-100 animate-in slide-in-from-bottom-2 flex items-center gap-2">
                <span aria-hidden="true">⚠️</span>
                {errorServidor}
              </div>
            )}
            <div className="flex justify-between items-center">
            <p className="text-xs text-slate-400 font-bold hidden sm:block">Datos Clínicos se resguardarán de forma segura</p>
            <div className="flex gap-3 ml-auto">
              {paso > 1 ? (
                <button
                  type="button"
                  onClick={retrocederPaso}
                  className="px-5 py-2 rounded-lg font-bold text-sm text-slate-600 border border-slate-300 bg-white hover:bg-slate-100 transition"
                >
                  ← Atrás
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onCerrar}
                  className="px-5 py-2 rounded-lg font-bold text-sm text-slate-500 hover:bg-slate-200 transition"
                >
                  Cancelar
                </button>
              )}

              {paso < 3 ? (
                <button
                  type="button"
                  onClick={avanzarPaso}
                  className="px-5 py-2 rounded-lg font-bold text-sm text-white bg-emerald-600 hover:bg-emerald-700 shadow transition"
                >
                  Siguiente →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmit(manejarSubmit)}
                  disabled={guardando}
                  className="px-6 py-2 rounded-lg font-bold text-sm text-white bg-emerald-600 hover:bg-emerald-700 shadow flex items-center gap-2 disabled:opacity-70 transition"
                >
                  {guardando ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Guardando...
                    </>
                  ) : pacienteAEditar ? "Actualizar Expediente" : "Registrar Expediente"}
                </button>
              )}
            </div>
          </div>
          </div>
        </form>

      </div>
    </div>
  );
}
