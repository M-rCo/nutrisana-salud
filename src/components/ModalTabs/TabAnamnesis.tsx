"use client";

import { useState } from "react";

export const CATEGORIAS_ALIMENTOS: Record<string, string[]> = {
  Carnes: ["Pollo", "Pescado", "Carne", "Pavo", "Cerdo", "Huevo", "Visceras", "Enlatado de pescado", "Jamon", "Otros"],
  Cereales: ["Avena", "Arroz", "Quinua", "Trigo", "Choclo", "Pan", "Otros"],
  Tuberculos: ["Papa", "Camote", "Yuca", "Olluco", "Betarraga", "Otros"],
  Menestras: ["Lenteja", "Pallares", "Garbanzos", "Frijol canario", "Frijol negro/guinda/rojo", "Frijol castilla", "Frijol panamito", "Alberjita partida", "Otros"],
  Frutas: ["Papaya", "Piña", "Sandia", "Melon", "Granadilla", "Fresas", "Arandanos", "Uvas", "Aguaymanto", "Manzanas", "Peras", "Platanos", "Mandarina", "Naranjas", "Duraznos", "Tuna", "Kiwi", "Pitahaya", "Otros"],
  Verduras: ["Lechuga", "Espinaca", "Rabanito", "Cebolla", "Tomate", "Pimiento", "Zanahoria", "Berenjena", "Caigua", "Apio", "Zapallo italiano/zuccini", "Zapallo", "Pepinillo", "Brocoli", "Vainita", "Coliflor", "Otros"],
  Lacteos: ["Leche entera", "Leche sin lactosa", "Yogurt", "Yogurt griego", "Kefir", "Queso", "Otros"],
  Semillas: ["Chia", "Linaza", "Ajonjoli", "Semilla de girasol", "Otros"],
  Grasas_Saludables: ["Aceituna", "Palta", "Aceite de oliva", "Aceite de ajonjoli", "Almendras", "Pecanas", "Nueces", "Mani", "Pistachos", "Cashews", "Mantequilla de mani", "Mantequilla de almendras", "Otros"],
  Endulzantes: ["Azucar blanca", "Azucar Rubia", "Panela", "Miel", "Estevia (polvo, liquido)", "Edulcorante (pastilla, polvo, liquido)"],
  Fast_Food_y_Frituras: ["Pollo a la brasa", "Hamburguesas", "Pizza", "Salchipapa/Frituras", "Embutidos (hot dog/chorizo)", "Comida China/Chifa"],
  Snacks_y_Dulces: ["Galletas/Chocolates", "Postres/Pastelería", "Helados", "Pan dulce", "Snacks salados (papas, chifles)"],
  Bebidas_y_Salsas: ["Gaseosas regulares", "Jugos de caja/frugos", "Bebidas alcohólicas (Cerveza/Tragos)", "Mayonesa/Cremas", "Bebidas energizantes"]
};

interface TabAnamnesisProps {
  register?: any;
  watch?: any;
  setValue?: any;
  errors?: any;
  datosFormulario?: any;
  manejarCambio?: (campo: string, valor: any) => void;
  manejarOtroAlimento?: (categoria: string, valor: string) => void;
  alternarAlimento?: (alimento: string) => void;
  manejarOtroAversion?: (categoria: string, valor: string) => void;
  alternarAversion?: (alimento: string) => void;
}

export default function TabAnamnesis({
  register,
  watch,
  setValue,
  datosFormulario = {},
  manejarCambio,
  manejarOtroAlimento,
  alternarAlimento,
  manejarOtroAversion,
  alternarAversion
}: TabAnamnesisProps) {
  const sexo = watch ? watch("sexo") || "Masculino" : datosFormulario.sexo || "Masculino";

  const [inputPreferido, setInputPreferido] = useState("");
  const [inputTrampa, setInputTrampa] = useState("");
  const [inputAversion, setInputAversion] = useState("");

  const presionarEnterPreferido = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      agregarPreferido();
    }
  };

  const presionarEnterTrampa = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      agregarTrampa();
    }
  };

  const presionarEnterAversion = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      agregarAversion();
    }
  };

  const agregarPreferido = () => {
    if (inputPreferido.trim()) {
      const actuales = watch ? watch("platos_preferidos") || [] : datosFormulario.platos_preferidos || [];
      if (!actuales.includes(inputPreferido.trim())) {
        if (setValue) setValue("platos_preferidos", [...actuales, inputPreferido.trim()]);
        manejarCambio?.("platos_preferidos", [...actuales, inputPreferido.trim()]);
      }
      setInputPreferido("");
    }
  };

  const agregarTrampa = () => {
    if (inputTrampa.trim()) {
      const actuales = watch ? watch("alimentosTrampa") || [] : datosFormulario.alimentosTrampa || [];
      if (!actuales.includes(inputTrampa.trim())) {
        if (setValue) setValue("alimentosTrampa", [...actuales, inputTrampa.trim()]);
        manejarCambio?.("alimentosTrampa", [...actuales, inputTrampa.trim()]);
      }
      setInputTrampa("");
    }
  };

  const agregarAversion = () => {
    if (inputAversion.trim()) {
      const actuales = watch ? watch("aversiones") || [] : datosFormulario.aversiones || [];
      if (!actuales.includes(inputAversion.trim())) {
        if (setValue) setValue("aversiones", [...actuales, inputAversion.trim()]);
        manejarCambio?.("aversiones", [...actuales, inputAversion.trim()]);
      }
      setInputAversion("");
    }
  };

  const quitarPreferido = (plato: string) => {
    const actuales = watch ? watch("platos_preferidos") || [] : datosFormulario.platos_preferidos || [];
    if (setValue) setValue("platos_preferidos", actuales.filter((p: string) => p !== plato));
    manejarCambio?.("platos_preferidos", actuales.filter((p: string) => p !== plato));
  };

  const quitarTrampa = (plato: string) => {
    const actuales = watch ? watch("alimentosTrampa") || [] : datosFormulario.alimentosTrampa || [];
    if (setValue) setValue("alimentosTrampa", actuales.filter((p: string) => p !== plato));
    manejarCambio?.("alimentosTrampa", actuales.filter((p: string) => p !== plato));
  };

  const quitarAversion = (alimento: string) => {
    const actuales = watch ? watch("aversiones") || [] : datosFormulario.aversiones || [];
    if (setValue) setValue("aversiones", actuales.filter((p: string) => p !== alimento));
    manejarCambio?.("aversiones", actuales.filter((p: string) => p !== alimento));
  };

  const marcarTodosEnCategoria = (alimentos: string[]) => {
    const actuales = watch ? watch("alimentos_frecuentes") || [] : datosFormulario.alimentos_frecuentes || [];
    const nuevos = [...actuales];
    // PASO 2: Excluir 'Otros' para no cruzar el estado del input de texto libre
    alimentos.filter(a => a !== 'Otros').forEach(a => {
      if (!nuevos.includes(a)) nuevos.push(a);
    });
    if (setValue) setValue("alimentos_frecuentes", nuevos);
    manejarCambio?.("alimentos_frecuentes", nuevos);
  };

  return (
    <div className="space-y-8 animate-in slide-in-from-right-4 duration-300">

      {/* Sección 0: Tipo de Paciente (Flujo Clínico Especial) */}
      <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4">
        <h3 className="text-sm font-black text-blue-800 mb-3">Tipo de Paciente</h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Botón REGULAR siempre visible */}
          <button
            type="button"
            onClick={() => manejarCambio?.("tipo_paciente", "REGULAR")}
            className={`py-2 px-3 rounded-xl text-xs font-black uppercase tracking-wide border transition-all ${
              datosFormulario?.tipo_paciente === "REGULAR" || !datosFormulario?.tipo_paciente
                ? "bg-slate-800 text-white border-slate-800"
                : "bg-white text-slate-500 border-slate-200 hover:border-slate-400"
            }`}
          >
            👤 Regular
          </button>

          {/* Botón BARIÁTRICO siempre visible */}
          <button
            type="button"
            onClick={() => manejarCambio?.("tipo_paciente", "BARIATRICO")}
            className={`py-2 px-3 rounded-xl text-xs font-black uppercase tracking-wide border transition-all ${
              datosFormulario?.tipo_paciente === "BARIATRICO"
                ? "bg-purple-600 text-white border-purple-600"
                : "bg-white text-slate-500 border-slate-200 hover:border-slate-400"
            }`}
          >
            🏥 Bariátrico
          </button>

          {/* Botón GESTANTE solo para mujeres */}
          {sexo === "Femenino" && (
            <button
              type="button"
              onClick={() => manejarCambio?.("tipo_paciente", "GESTANTE")}
              className={`py-2 px-3 rounded-xl text-xs font-black uppercase tracking-wide border transition-all ${
                datosFormulario?.tipo_paciente === "GESTANTE"
                  ? "bg-pink-500 text-white border-pink-500"
                  : "bg-white text-slate-500 border-slate-200 hover:border-slate-400"
              }`}
            >
              🤰 Gestante
            </button>
          )}
        </div>

        {/* Campos condicionales: BARIÁTRICO */}
        {datosFormulario?.tipo_paciente === "BARIATRICO" && (
          <div className="mt-4 grid grid-cols-2 gap-3 p-3 bg-purple-50 rounded-xl border border-purple-100">
            <div>
              <label className="block text-xs font-bold text-purple-800 mb-1">Tipo de Cirugía</label>
              <select
                value={datosFormulario?.tipo_cirugia || ""}
                onChange={e => manejarCambio?.("tipo_cirugia", e.target.value)}
                className="w-full border border-purple-200 rounded px-2 py-1.5 text-sm focus:ring-2 focus:ring-purple-500 bg-white"
              >
                <option value="">Seleccionar...</option>
                <option>Manga Gástrica</option>
                <option>Bypass Gástrico</option>
                <option>Balón Gástrico</option>
                <option>Banda Gástrica</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-purple-800 mb-1">Fecha de Cirugía</label>
              <input
                type="date"
                value={datosFormulario?.fecha_cirugia || ""}
                onChange={e => manejarCambio?.("fecha_cirugia", e.target.value)}
                className="w-full border border-purple-200 rounded px-2 py-1.5 text-sm focus:ring-2 focus:ring-purple-500 bg-white"
              />
            </div>
          </div>
        )}

        {/* Campos condicionales: GESTANTE */}
        {datosFormulario?.tipo_paciente === "GESTANTE" && (
          <div className="mt-4 grid grid-cols-2 gap-3 p-3 bg-pink-50 rounded-xl border border-pink-100">
            <div>
              <label className="block text-xs font-bold text-pink-800 mb-1">Semanas de Gestación</label>
              <input
                type="number"
                min="1" max="42"
                value={datosFormulario?.semanas_gestacion || ""}
                onChange={e => manejarCambio?.("semanas_gestacion", e.target.value)}
                placeholder="Ej: 16"
                className="w-full border border-pink-200 rounded px-2 py-1.5 text-sm focus:ring-2 focus:ring-pink-500 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-pink-800 mb-1">Trimestre</label>
              <div className="text-sm font-bold text-pink-600 py-2">
                {!datosFormulario?.semanas_gestacion ? "—"
                  : datosFormulario.semanas_gestacion <= 13 ? "1er Trimestre (1-13 sem)"
                  : datosFormulario.semanas_gestacion <= 26 ? "2do Trimestre (14-26 sem)"
                  : "3er Trimestre (27+ sem)"}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Sección 1: Hábitos Generales */}
      <div>
        <h3 className="text-sm font-black text-emerald-800 mb-4 bg-emerald-50 p-2 rounded">Hábitos y Clínica</h3>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Objetivo General</label>
            <select 
              value={datosFormulario?.objetivo_consulta || ""} 
              onChange={e => manejarCambio?.("objetivo_consulta", e.target.value)} 
              className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">-- Seleccionar --</option>
              <option value="Pérdida de Peso">Pérdida de Peso</option>
              <option value="Ganancia Muscular">Ganancia Muscular</option>
              <option value="Recomposición Corporal">Recomposición Corporal</option>
              <option value="Mantenimiento">Mantenimiento</option>
              <option value="Patología Clínica">Patología Clínica</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Actividad Física</label>
            <select value={datosFormulario?.actividad_fisica || ""} onChange={e => manejarCambio?.("actividad_fisica", e.target.value)} className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm focus:ring-2 focus:ring-emerald-500">
              <option>Sedentario</option>
              <option>Ligera (1-2 días)</option>
              <option>Moderada (3-4 días)</option>
              <option>Intensa (5+ días)</option>
            </select>
            <div className="flex flex-wrap gap-1 mt-2">
              {["Pesas/Gym", "Cardio/Running", "Natación", "Fútbol/Deporte", "Ciclismo", "Yoga/Pilates", "Otro"].map(act => {
                const seleccionado = datosFormulario?.actividadesEspecificas?.includes(act) || false;
                return (
                  <button
                    key={act}
                    type="button"
                    onClick={() => {
                      const actuales = datosFormulario?.actividadesEspecificas || [];
                      const nuevos = seleccionado 
                        ? actuales.filter((a: string) => a !== act)
                        : [...actuales, act];
                      if (setValue) setValue("actividadesEspecificas", nuevos);
                      manejarCambio?.("actividadesEspecificas", nuevos);
                    }}
                    className={`px-2 py-1 text-[10px] rounded border transition-colors ${
                      seleccionado ? "bg-emerald-100 text-emerald-800 border-emerald-500 font-bold" : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {act}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Entorno de Entrenamiento</label>
            <select
              value={datosFormulario?.entornoEntrenamiento || "No especificado"}
              onChange={e => manejarCambio?.("entornoEntrenamiento", e.target.value)}
              className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm focus:ring-2 focus:ring-emerald-500"
            >
              <option>No especificado</option>
              <option>Gimnasio Completo</option>
              <option>Casa (Con Ligas/Pesas)</option>
              <option>Casa (Solo peso corporal)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Horas de Sueño</label>
            <select value={datosFormulario?.horas_sueno || ""} onChange={e => manejarCambio?.("horas_sueno", e.target.value)} className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm focus:ring-2 focus:ring-emerald-500">
              <option>Menos de 6 horas</option>
              <option>6-8 horas</option>
              <option>Más de 8 horas</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Consumo Diario Agua</label>
            <select value={datosFormulario?.consumo_agua || ""} onChange={e => manejarCambio?.("consumo_agua", e.target.value)} className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm focus:ring-2 focus:ring-emerald-500">
              <option>Menos de 1 Litro</option>
              <option>1-2 Litros</option>
              <option>Más de 2 Litros</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Tabaco</label>
            <select value={datosFormulario?.tabaco || ""} onChange={e => manejarCambio?.("tabaco", e.target.value)} className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm focus:ring-2 focus:ring-emerald-500">
              <option>No</option>
              <option>Ocasional</option>
              <option>Frecuente</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Alcohol</label>
            <select value={datosFormulario?.alcohol || ""} onChange={e => manejarCambio?.("alcohol", e.target.value)} className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm focus:ring-2 focus:ring-emerald-500">
              <option>No</option>
              <option>Fines de Semana</option>
              <option>Frecuente</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Nivel de Estrés</label>
            <select value={datosFormulario?.nivel_estres || ""} onChange={e => manejarCambio?.("nivel_estres", e.target.value)} className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm focus:ring-2 focus:ring-emerald-500">
              <option value="">Sin datos</option>
              <option>Bajo</option>
              <option>Moderado</option>
              <option>Alto</option>
              <option>Muy Alto / Crónico</option>
            </select>
          </div>

          {/* === PERFIL HORMONAL (solo mujeres) === */}
          {sexo === "Femenino" && (
            <>
              <div className="col-span-2 lg:col-span-3 mt-2">
                <div className="bg-pink-50 border border-pink-100 rounded-xl p-3">
                  <p className="text-xs font-black text-pink-800 mb-3 uppercase tracking-wide">🩷 Perfil Hormonal (Mujeres)</p>
                  <div className="grid grid-cols-2 gap-3">
                    {/* Estado Hormonal */}
                    <div>
                      <label className="block text-xs font-bold text-pink-700 mb-1">Estado Hormonal</label>
                      <select
                        value={datosFormulario?.estadoHormonal || "No especificado"}
                        onChange={e => manejarCambio?.("estadoHormonal", e.target.value)}
                        className="w-full border border-pink-200 rounded px-2 py-1.5 text-sm focus:ring-2 focus:ring-pink-500 bg-white text-slate-800"
                      >
                        <option value="No especificado">No especificado</option>
                        <option value="Menstruación Regular">Menstruación Regular</option>
                        <option value="Menstruación Irregular">Menstruación Irregular</option>
                        <option value="SOP (Ovario Poliquístico)">SOP (Ovario Poliquístico)</option>
                        <option value="Menopausia">Menopausia</option>
                        <option value="Gestante">Gestante</option>
                      </select>
                    </div>
                    {/* Uso Anticonceptivos */}
                    <div>
                      <label className="block text-xs font-bold text-pink-700 mb-1">Uso de Anticonceptivos</label>
                      <select
                        value={datosFormulario?.uso_anticonceptivos || "No"}
                        onChange={e => {
                          manejarCambio?.("uso_anticonceptivos", e.target.value);
                          if (setValue) setValue("uso_anticonceptivos", e.target.value);
                        }}
                        className="w-full border border-pink-200 rounded px-2 py-1.5 text-sm focus:ring-2 focus:ring-pink-500 bg-white text-slate-800"
                      >
                        <option value="No">No usa</option>
                        <option value="Pastillas Orales">Pastillas Orales</option>
                        <option value="Inyección/Implante">Inyección / Implante</option>
                        <option value="DIU Hormonal">DIU Hormonal</option>
                        <option value="Otro">Otro</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

        </div>

        <div className="mt-8">
          <h4 className="text-xs font-black text-emerald-700 mb-3 uppercase tracking-wider relative">
            <span className="pr-2 bg-emerald-50">Historia Clínica Detallada</span>
            <div className="absolute top-1/2 left-0 w-full h-px bg-emerald-200 -z-10"></div>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

            {/* 1. Condiciones */}
            <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm">
              <p className="text-sm font-bold text-slate-800 mb-1">Condiciones Médicas</p>
              <p className="text-xs text-slate-500 mb-3">(Ej: Diabetes, Hipertensión)</p>
              <div className="space-y-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="condiciones_medicas"
                    checked={datosFormulario.condiciones_medicas === "No" || !datosFormulario.condiciones_medicas}
                    onChange={() => manejarCambio?.("condiciones_medicas", "No")}
                    className="text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer" />
                  <span className="text-sm font-semibold text-slate-700">No</span>
                </label>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-2 cursor-pointer shrink-0">
                    <input type="radio" name="condiciones_medicas"
                      checked={datosFormulario.condiciones_medicas !== "No" && datosFormulario.condiciones_medicas !== ""}
                      onChange={() => manejarCambio?.("condiciones_medicas", " ")}
                      className="text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer" />
                    <span className="text-sm font-semibold text-slate-700">Sí:</span>
                  </label>
                  <input type="text" placeholder="Escriba aquí..."
                    value={datosFormulario.condiciones_medicas !== "No" ? datosFormulario.condiciones_medicas : ""}
                    onChange={e => manejarCambio?.("condiciones_medicas", e.target.value)}
                    disabled={datosFormulario.condiciones_medicas === "No" || !datosFormulario.condiciones_medicas}
                    className={`flex-1 border-b py-1 text-sm focus:outline-none transition-colors ${datosFormulario.condiciones_medicas !== "No" && datosFormulario.condiciones_medicas !== "" ? "border-emerald-500 bg-transparent text-slate-800" : "border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed"}`} />
                </div>
              </div>
            </div>

            {/* 2. Farmacos */}
            <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm">
              <p className="text-sm font-bold text-slate-800 mb-1">Consumo de Fármacos</p>
              <p className="text-xs text-slate-500 mb-3">(Ej: Levotiroxina, Metformina)</p>
              <div className="space-y-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="farmacos"
                    checked={datosFormulario.farmacos === "No" || !datosFormulario.farmacos}
                    onChange={() => manejarCambio?.("farmacos", "No")}
                    className="text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer" />
                  <span className="text-sm font-semibold text-slate-700">No</span>
                </label>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-2 cursor-pointer shrink-0">
                    <input type="radio" name="farmacos"
                      checked={datosFormulario.farmacos !== "No" && datosFormulario.farmacos !== ""}
                      onChange={() => manejarCambio?.("farmacos", " ")}
                      className="text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer" />
                    <span className="text-sm font-semibold text-slate-700">Sí:</span>
                  </label>
                  <input type="text" placeholder="Escriba aquí..."
                    value={datosFormulario.farmacos !== "No" ? datosFormulario.farmacos : ""}
                    onChange={e => manejarCambio?.("farmacos", e.target.value)}
                    disabled={datosFormulario.farmacos === "No" || !datosFormulario.farmacos}
                    className={`flex-1 border-b py-1 text-sm focus:outline-none transition-colors ${datosFormulario.farmacos !== "No" && datosFormulario.farmacos !== "" ? "border-emerald-500 bg-transparent text-slate-800" : "border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed"}`} />
                </div>
              </div>
            </div>

            {/* 3. Suplementacion */}
            <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm">
              <p className="text-sm font-bold text-slate-800 mb-1">Suplementación</p>
              <p className="text-xs text-slate-500 mb-3">(Ej: Proteína Whey, Creatina)</p>
              <div className="space-y-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="suplementos"
                    checked={datosFormulario.suplementos === "No" || !datosFormulario.suplementos}
                    onChange={() => manejarCambio?.("suplementos", "No")}
                    className="text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer" />
                  <span className="text-sm font-semibold text-slate-700">No</span>
                </label>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-2 cursor-pointer shrink-0">
                    <input type="radio" name="suplementos"
                      checked={datosFormulario.suplementos !== "No" && datosFormulario.suplementos !== ""}
                      onChange={() => manejarCambio?.("suplementos", " ")}
                      className="text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer" />
                    <span className="text-sm font-semibold text-slate-700">Sí:</span>
                  </label>
                  <input type="text" placeholder="Escriba aquí..."
                    value={datosFormulario.suplementos !== "No" ? datosFormulario.suplementos : ""}
                    onChange={e => manejarCambio?.("suplementos", e.target.value)}
                    disabled={datosFormulario.suplementos === "No" || !datosFormulario.suplementos}
                    className={`flex-1 border-b py-1 text-sm focus:outline-none transition-colors ${datosFormulario.suplementos !== "No" && datosFormulario.suplementos !== "" ? "border-emerald-500 bg-transparent text-slate-800" : "border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed"}`} />
                </div>
              </div>
            </div>

            {/* 4. Alergias */}
            <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm">
              <p className="text-sm font-bold text-slate-800 mb-1">Alergias / Intolerancias</p>
              <p className="text-xs text-slate-500 mb-3">(Ej: Lactosa, gluten)</p>
              <div className="space-y-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="alergias"
                    checked={datosFormulario.alergias === "No" || !datosFormulario.alergias}
                    onChange={() => manejarCambio?.("alergias", "No")}
                    className="text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer" />
                  <span className="text-sm font-semibold text-slate-700">No</span>
                </label>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-2 cursor-pointer shrink-0">
                    <input type="radio" name="alergias"
                      checked={datosFormulario.alergias !== "No" && datosFormulario.alergias !== ""}
                      onChange={() => manejarCambio?.("alergias", " ")}
                      className="text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer" />
                    <span className="text-sm font-semibold text-slate-700">Sí:</span>
                  </label>
                  <input type="text" placeholder="Escriba aquí..."
                    value={datosFormulario.alergias !== "No" ? datosFormulario.alergias : ""}
                    onChange={e => manejarCambio?.("alergias", e.target.value)}
                    disabled={datosFormulario.alergias === "No" || !datosFormulario.alergias}
                    className={`flex-1 border-b py-1 text-sm focus:outline-none transition-colors ${datosFormulario.alergias !== "No" && datosFormulario.alergias !== "" ? "border-emerald-500 bg-transparent text-slate-800" : "border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed"}`} />
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Perfil Metabólico */}
        <div className="mt-8">
          <h4 className="text-xs font-black text-emerald-700 mb-3 uppercase tracking-wider relative">
            <span className="pr-2 bg-emerald-50">Perfil Metabólico y Conductual</span>
            <div className="absolute top-1/2 left-0 w-full h-px bg-emerald-200 -z-10"></div>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Ritmo Digestivo</label>
              <select
                value={datosFormulario.ritmo_digestivo || ""}
                onChange={e => manejarCambio?.("ritmo_digestivo", e.target.value)}
                className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm focus:ring-2 focus:ring-emerald-500"
              >
                <option>Normal (1-2 veces al día)</option>
                <option>Lento / Estreñimiento (cada 2-3 días)</option>
                <option>Muy lento (cada 4+ días)</option>
                <option>Acelerado / Diarrea</option>
              </select>
            </div>

            <div>
              <p className="block text-xs font-bold text-slate-600 mb-1">Síntomas Gastrointestinales</p>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                {["Ninguno", "Distensión / Gases (Hinchazón)", "Acidez / Reflujo", "Gastritis / Úlcera"].map(sintoma => (
                  <label key={sintoma} className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={datosFormulario.sintomas_gastrointestinales?.includes(sintoma) || false}
                      onChange={e => {
                        let actual = datosFormulario.sintomas_gastrointestinales || [];
                        if (e.target.checked) {
                          if (sintoma === "Ninguno") {
                            actual = ["Ninguno"];
                          } else {
                            actual = [...actual.filter((s: string) => s !== "Ninguno"), sintoma];
                          }
                        } else {
                          actual = actual.filter((s: string) => s !== sintoma);
                        }
                        manejarCambio?.("sintomas_gastrointestinales", actual);
                      }}
                      className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 w-3.5 h-3.5"
                    />
                    <span className="text-xs text-slate-700 font-medium">{sintoma}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Patrón de Ansiedad por Comida</label>
              <select
                value={datosFormulario.patron_ansiedad || ""}
                onChange={e => manejarCambio?.("patron_ansiedad", e.target.value)}
                className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm focus:ring-2 focus:ring-emerald-500"
              >
                <option>Controlada / Sin ansiedad</option>
                <option>Dulces (Tardes / Noches)</option>
                <option>Salados y Grasas</option>
                <option>Picoteo constante por estrés</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Frecuencia de Comidas Actual</label>
              <select
                value={datosFormulario.frecuencia_comidas || ""}
                onChange={e => manejarCambio?.("frecuencia_comidas", e.target.value)}
                className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm focus:ring-2 focus:ring-emerald-500"
              >
                <option>1 a 2 comidas al día</option>
                <option>3 comidas al día</option>
                <option>4 a 5 comidas al día</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Comidas Libres / Antojos</label>
              <select
                {...(register ? register("comidas_libres_antojos") : {})}
                className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm focus:ring-2 focus:ring-emerald-500"
                value={watch ? watch("comidas_libres_antojos") : datosFormulario.comidas_libres_antojos}
                onChange={e => {
                  if (setValue) setValue("comidas_libres_antojos", e.target.value);
                  manejarCambio?.("comidas_libres_antojos", e.target.value);
                }}
              >
                <option>Ninguna / Muy Rara vez</option>
                <option>1 a 2 veces por semana</option>
                <option>3 a 4 veces por semana</option>
                <option>Casi todos los días</option>
              </select>
            </div>
          </div>
        </div>

        {/* Recordatorio 24h */}
        <div className="mt-8">
          <h4 className="text-xs font-black text-emerald-700 mb-3 uppercase tracking-wider relative">
            <span className="pr-2 bg-emerald-50">Recordatorio de 24 Horas (Anamnesis Alimentaria)</span>
            <div className="absolute top-1/2 left-0 w-full h-px bg-emerald-200 -z-10"></div>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { id: "Ayunas", keyText: "recordatorio_24h_ayunas", keyTime: "horaAyunas" },
              { id: "Desayuno", keyText: "recordatorio_24h_desayuno", keyTime: "horaDesayuno" },
              { id: "Media Mañana", keyText: "recordatorio_24h_media_manana", keyTime: "horaMediaManana" },
              { id: "Almuerzo", keyText: "recordatorio_24h_almuerzo", keyTime: "horaAlmuerzo" },
              { id: "Media Tarde", keyText: "recordatorio_24h_media_tarde", keyTime: "horaMediaTarde" },
              { id: "Cena", keyText: "recordatorio_24h_cena", keyTime: "horaCena" }
            ].map(comida => (
              <div key={comida.id} className="bg-slate-50 border border-slate-200 p-3 rounded-lg shadow-sm">
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-xs font-bold text-slate-600">{comida.id}</label>
                  <input
                    type="time"
                    {...(register ? register(comida.keyTime) : {})}
                    value={watch ? watch(comida.keyTime) : datosFormulario[comida.keyTime] || ""}
                    onChange={e => {
                      if (setValue) setValue(comida.keyTime, e.target.value);
                      manejarCambio?.(comida.keyTime, e.target.value);
                    }}
                    className="border border-slate-300 rounded px-1 py-0.5 text-xs bg-white focus:ring-1 focus:ring-emerald-500 text-slate-600"
                  />
                </div>
                <textarea
                  {...(register ? register(comida.keyText) : {})}
                  value={watch ? watch(comida.keyText) : datosFormulario[comida.keyText] || ""}
                  onChange={e => {
                    if (setValue) setValue(comida.keyText, e.target.value);
                    manejarCambio?.(comida.keyText, e.target.value);
                  }}
                  className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 bg-white"
                  rows={2}
                  placeholder={`Ej. ¿Qué comió en ${comida.id.toLowerCase()}?`}
                ></textarea>
              </div>
            ))}
          </div>
        </div>

        {/* Platos Favoritos y Alimentos Trampa */}
        <div className="mt-8">
          <h4 className="text-xs font-black text-emerald-700 mb-3 uppercase tracking-wider relative">
            <span className="pr-2 bg-emerald-50">Platos Favoritos y Alimentos Trampa</span>
            <div className="absolute top-1/2 left-0 w-full h-px bg-emerald-200 -z-10"></div>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm">
              <label className="block text-sm font-bold text-slate-800 mb-2">Platos Preferidos</label>
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  className="flex-1 border border-slate-300 rounded px-3 py-1.5 text-sm focus:ring-2 focus:ring-emerald-500"
                  placeholder="Ej. Ceviche, Lomo Saltado..."
                  value={inputPreferido}
                  onChange={(e) => setInputPreferido(e.target.value)}
                  onKeyDown={presionarEnterPreferido}
                />
                <button type="button" onClick={agregarPreferido} className="bg-emerald-600 text-white px-3 py-1.5 rounded font-bold hover:bg-emerald-700">+</button>
              </div>
              <div className="flex flex-wrap gap-2">
                {(watch ? watch("platos_preferidos") || [] : datosFormulario.platos_preferidos || []).map((plato: string) => (
                  <span key={plato} className="bg-emerald-100 text-emerald-800 text-xs px-2 py-1 rounded-full flex items-center gap-1 border border-emerald-300">
                    {plato}
                    <button type="button" onClick={() => quitarPreferido(plato)} className="text-emerald-600 hover:text-emerald-900 font-bold">×</button>
                  </span>
                ))}
              </div>
            </div>
            <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm">
              <label className="block text-sm font-bold text-amber-800 mb-2">Alimentos Trampa</label>
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  className="flex-1 border border-slate-300 rounded px-3 py-1.5 text-sm focus:ring-2 focus:ring-amber-500"
                  placeholder="Ej. Pizza, Hamburguesa, Helado..."
                  value={inputTrampa}
                  onChange={(e) => setInputTrampa(e.target.value)}
                  onKeyDown={presionarEnterTrampa}
                />
                <button type="button" onClick={agregarTrampa} className="bg-amber-500 text-white px-3 py-1.5 rounded font-bold hover:bg-amber-600">+</button>
              </div>
              <div className="flex flex-wrap gap-2">
                {(watch ? watch("alimentosTrampa") || [] : datosFormulario.alimentosTrampa || []).map((plato: string) => (
                  <span key={plato} className="bg-amber-100 text-amber-800 text-xs px-2 py-1 rounded-full flex items-center gap-1 border border-amber-300">
                    {plato}
                    <button type="button" onClick={() => quitarTrampa(plato)} className="text-amber-600 hover:text-amber-900 font-bold">×</button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sección 2: Preferencias Alimentarias */}
      <div>
        <div className="flex justify-between items-center mb-4 bg-emerald-50 p-2 rounded">
          <h3 className="text-sm font-black text-emerald-800">Preferencias Alimentarias (Lo que consume y le gusta)</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Object.entries(CATEGORIAS_ALIMENTOS).map(([catNombre, alimentos]) => (
            <div key={catNombre} className="bg-slate-50 border border-slate-200 p-3 rounded-lg flex flex-col">
              <div className="flex justify-between items-center mb-2">
                <p className="text-xs font-black text-slate-600 uppercase">{catNombre.replace(/_/g, ' ')}</p>
                <button type="button" onClick={() => marcarTodosEnCategoria(alimentos)} className="text-[10px] font-bold text-emerald-600 hover:text-emerald-800">Marcar Todos</button>
              </div>
              <div className="flex flex-wrap gap-2 mb-3">
                {alimentos.map(alimento => {
                  const seleccionado = datosFormulario.alimentos_frecuentes?.includes(alimento) || false;
                  return (
                    <button
                      type="button"
                      key={alimento}
                      onClick={() => alternarAlimento?.(alimento)}
                      className={`px-2 py-1 rounded text-[10px] transition-all border ${seleccionado
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-500 font-bold shadow-sm'
                        : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-100'
                        }`}
                    >
                      {seleccionado && "✓ "}{alimento}
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                placeholder="Otros (especificar)..."
                value={datosFormulario.otros_alimentos_por_categoria?.[catNombre] || ""}
                onChange={(e) => manejarOtroAlimento?.(catNombre, e.target.value)}
                className="w-full text-[10px] border-b border-slate-300 bg-transparent py-1 focus:outline-none focus:border-emerald-500"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Sección 3: Aversiones */}
      <div>
        <h3 className="text-sm font-black text-red-800 mb-4 bg-red-50 p-2 rounded">Aversiones (Lo que NO come o le hace daño)</h3>
        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm">
          <label className="block text-sm font-bold text-slate-800 mb-1">Registro de Aversiones / Alergias</label>
          <p className="text-xs text-slate-500 mb-3">Escriba el alimento y presione Enter o Coma.</p>
          <div className="flex gap-2 mb-3">
            <input
              type="text"
              className="flex-1 border border-slate-300 rounded px-3 py-1.5 text-sm focus:ring-2 focus:ring-red-500"
              placeholder="Ej. Mondongo, Pescado, Lactosa..."
              value={inputAversion}
              onChange={(e) => setInputAversion(e.target.value)}
              onKeyDown={presionarEnterAversion}
            />
            <button type="button" onClick={agregarAversion} className="bg-red-600 text-white px-3 py-1.5 rounded font-bold hover:bg-red-700">+</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {(watch ? watch("aversiones") || [] : datosFormulario.aversiones || []).map((alimento: string) => (
              <span key={alimento} className="bg-red-100 text-red-800 text-xs px-2 py-1 rounded-full flex items-center gap-1 border border-red-300">
                {alimento}
                <button type="button" onClick={() => quitarAversion(alimento)} className="text-red-600 hover:text-red-900 font-bold">×</button>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Observaciones Clínicas */}
      <div>
        <h3 className="text-sm font-black text-emerald-800 mb-4 bg-emerald-50 p-2 rounded">Observaciones Clínicas de la Nutricionista</h3>
        <textarea
          {...(register ? register("observaciones_nutricionista") : {})}
          className="w-full border border-slate-300 rounded p-3 text-sm focus:ring-2 focus:ring-emerald-500 resize-y"
          rows={4}
          placeholder="Añade cualquier otra observación relevante (ej. Paciente refiere retención de líquidos en las mañanas, le cuesta comer pollo hervido, etc.)..."
        ></textarea>
      </div>

    </div>
  );
}
