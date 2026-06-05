// ─────────────────────────────────────────────────────────────────────────────
// AI NUTRITION SERVICE — Motor de Autocompletado de Macronutrientes
//
// Estado actual: Simulador con latencia artificial (UX realista).
// TODO: Reemplazar el bloque de lógica por una llamada real a la API de
//       OpenAI (gpt-4o) o Gemini (gemini-2.5-flash) cuando se requiera
//       precisión clínica > 95% con alimentos no cubiertos por los patrones.
//
// Patrones incluidos (gastronomía peruana + dieta occidental común):
//   · Proteínas: pollo, pavita, pescado, atún, huevo, res, cerdo, salmón
//   · Carbos complejos: avena, quinua, camote, papa, arroz integral, pan
//   · Grasas saludables: palta, almendra, nuez, maní, aceite oliva, chía
//   · Lácteos: leche, yogurt, queso, kéfir
//   · Vegetales: espinaca, brócoli, zanahoria, tomate, lechuga
//   · Frutas: plátano, manzana, fresa, papaya, maracuyá
//   · Menestras: lenteja, frijol, garbanzo, pallares
// ─────────────────────────────────────────────────────────────────────────────

export interface SugerenciaNutricional {
  kcal:  number;
  prot:  number;
  carb:  number;
  grasa: number;
  fibra: number; // g de fibra alimentaria — clave para saciedad en déficit calórico
  tags:  string[];
}

export const TAGS_DISPONIBLES = [
  // Momentos del día
  "Desayuno",
  "Media Mañana",
  "Almuerzo",
  "Media Tarde",
  "Cena",
  // Categorías clínicas generales
  "Alto en Proteína",
  "Carbo Complejo",
  "Grasas Saludables",
  "Bajo IG",
  "Sin Gluten",
  "Bajo en Sodio",
  // Tags de pérdida de peso / déficit calórico
  "Alta Saciedad",
  "Baja Densidad Calórica",
  "Cero Azúcar",
  "Alto en Fibra",
  "General",
] as const;

export type TagNutricional = typeof TAGS_DISPONIBLES[number];

// ─────────────────────────────────────────────────────────────────────────────
// MOTOR PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
export async function analizarIngredienteIA(
  nombreAlimento: string
): Promise<SugerenciaNutricional> {
  // Latencia artificial para UX realista (spinner convincente)
  await new Promise((resolve) => setTimeout(resolve, 1400));

  const n = nombreAlimento.toLowerCase().trim();

  // ── Proteínas Magras ──────────────────────────────────────────────────────
  if (n.includes("pollo") || n.includes("pechuga") || n.includes("pavita") || n.includes("pavo")) {
    return { kcal: 165, prot: 31, carb: 0, grasa: 3.6, fibra: 0,
      tags: ["Almuerzo", "Cena", "Alto en Proteína", "Bajo en Sodio", "Alta Saciedad", "Cero Azúcar"] };
  }

  if (n.includes("pescado") || n.includes("bonito") || n.includes("jurel") || n.includes("caballa")) {
    return { kcal: 138, prot: 24.5, carb: 0, grasa: 4.5, fibra: 0,
      tags: ["Almuerzo", "Cena", "Alto en Proteína", "Grasas Saludables", "Alta Saciedad", "Cero Azúcar"] };
  }

  if (n.includes("atun") || n.includes("atún") || n.includes("salmón") || n.includes("salmon")) {
    return { kcal: 208, prot: 20, carb: 0, grasa: 13, fibra: 0,
      tags: ["Almuerzo", "Cena", "Alto en Proteína", "Grasas Saludables", "Cero Azúcar"] };
  }

  if (n.includes("huevo") || n.includes("clara")) {
    return { kcal: 155, prot: 13, carb: 1.1, grasa: 11, fibra: 0,
      tags: ["Desayuno", "Media Mañana", "Alto en Proteína", "Alta Saciedad", "Cero Azúcar"] };
  }

  if (n.includes("carne") || n.includes("res") || n.includes("lomo") || n.includes("bistec")) {
    return { kcal: 250, prot: 26, carb: 0, grasa: 15, fibra: 0,
      tags: ["Almuerzo", "Cena", "Alto en Proteína", "Cero Azúcar"] };
  }

  if (n.includes("cerdo") || n.includes("chancho")) {
    return { kcal: 297, prot: 25, carb: 0, grasa: 21, fibra: 0,
      tags: ["Almuerzo", "Cena", "Alto en Proteína"] };
  }

  // ── Carbohidratos Complejos ───────────────────────────────────────────────
  if (n.includes("avena")) {
    return { kcal: 389, prot: 16.9, carb: 66, grasa: 6.9, fibra: 10.6,
      tags: ["Desayuno", "Media Mañana", "Carbo Complejo", "Bajo IG", "Alto en Fibra", "Alta Saciedad"] };
  }

  if (n.includes("quinua") || n.includes("quinoa")) {
    return { kcal: 368, prot: 14.1, carb: 64, grasa: 6.1, fibra: 7.0,
      tags: ["Almuerzo", "Cena", "Carbo Complejo", "Alto en Proteína", "Sin Gluten", "Alto en Fibra"] };
  }

  if (n.includes("camote")) {
    return { kcal: 86, prot: 1.6, carb: 20.1, grasa: 0.1, fibra: 3.0,
      tags: ["Almuerzo", "Cena", "Carbo Complejo", "Bajo IG", "Baja Densidad Calórica"] };
  }

  if (n.includes("papa") || n.includes("patata")) {
    return { kcal: 97, prot: 2.1, carb: 22.3, grasa: 0.1, fibra: 2.2,
      tags: ["Almuerzo", "Cena", "Carbo Complejo", "Baja Densidad Calórica"] };
  }

  if (n.includes("arroz integral") || n.includes("arroz integ")) {
    return { kcal: 111, prot: 2.6, carb: 23, grasa: 0.9, fibra: 1.8,
      tags: ["Almuerzo", "Cena", "Carbo Complejo", "Bajo IG"] };
  }

  if (n.includes("arroz")) {
    return { kcal: 130, prot: 2.7, carb: 28.2, grasa: 0.3, fibra: 0.4,
      tags: ["Almuerzo", "Cena", "Carbo Complejo"] };
  }

  if (n.includes("pan integral") || n.includes("centeno")) {
    return { kcal: 247, prot: 13, carb: 41, grasa: 4.2, fibra: 6.0,
      tags: ["Desayuno", "Media Tarde", "Carbo Complejo", "Bajo IG", "Alto en Fibra"] };
  }

  if (n.includes("pan") || n.includes("tostada")) {
    return { kcal: 265, prot: 9, carb: 49, grasa: 3.2, fibra: 2.7,
      tags: ["Desayuno", "Media Tarde", "Carbo Complejo"] };
  }

  if (n.includes("choclo") || n.includes("maiz") || n.includes("maíz")) {
    return { kcal: 96, prot: 3.4, carb: 21, grasa: 1.5, fibra: 2.4,
      tags: ["Almuerzo", "Media Tarde", "Carbo Complejo", "Sin Gluten"] };
  }

  // ── Grasas Saludables ─────────────────────────────────────────────────────
  if (n.includes("palta") || n.includes("aguacate")) {
    return { kcal: 160, prot: 2, carb: 9, grasa: 15, fibra: 6.7,
      tags: ["Desayuno", "Media Mañana", "Almuerzo", "Grasas Saludables", "Alto en Fibra", "Alta Saciedad"] };
  }

  if (n.includes("almendra") || n.includes("nuez") || n.includes("maní") || n.includes("mani")) {
    return { kcal: 579, prot: 21, carb: 21, grasa: 49, fibra: 12.5,
      tags: ["Media Mañana", "Media Tarde", "Grasas Saludables", "Alto en Proteína", "Alto en Fibra"] };
  }

  if (n.includes("chía") || n.includes("chia") || n.includes("linaza")) {
    return { kcal: 486, prot: 17, carb: 42, grasa: 31, fibra: 34.4,
      tags: ["Desayuno", "Media Mañana", "Grasas Saludables", "Bajo IG", "Alto en Fibra", "Alta Saciedad"] };
  }

  if (n.includes("aceite")) {
    return { kcal: 884, prot: 0, carb: 0, grasa: 100, fibra: 0,
      tags: ["General", "Grasas Saludables", "Cero Azúcar"] };
  }

  // ── Lácteos ───────────────────────────────────────────────────────────────
  if (n.includes("yogurt") || n.includes("yogur") || n.includes("kefir") || n.includes("kéfir")) {
    return { kcal: 59, prot: 6, carb: 7, grasa: 0.4, fibra: 0,
      tags: ["Desayuno", "Media Mañana", "Alto en Proteína", "Baja Densidad Calórica"] };
  }

  if (n.includes("leche")) {
    return { kcal: 61, prot: 3.2, carb: 4.8, grasa: 3.3, fibra: 0,
      tags: ["Desayuno", "Cena", "General"] };
  }

  if (n.includes("queso")) {
    return { kcal: 402, prot: 25, carb: 1.3, grasa: 33, fibra: 0,
      tags: ["Desayuno", "Media Mañana", "Alto en Proteína", "Cero Azúcar"] };
  }

  // ── Menestras (campeones de fibra) ────────────────────────────────────────
  if (
    n.includes("lenteja") || n.includes("frijol") || n.includes("garbanzo") ||
    n.includes("pallare") || n.includes("menestra")
  ) {
    return { kcal: 116, prot: 9, carb: 20, grasa: 0.4, fibra: 7.9,
      tags: ["Almuerzo", "Cena", "Alto en Proteína", "Carbo Complejo", "Bajo IG", "Alto en Fibra", "Alta Saciedad"] };
  }

  // ── Vegetales ─────────────────────────────────────────────────────────────
  if (
    n.includes("espinaca") || n.includes("brócoli") || n.includes("brocoli") ||
    n.includes("lechuga") || n.includes("tomate") || n.includes("zanahoria") ||
    n.includes("pepino") || n.includes("zapallo") || n.includes("zucchini")
  ) {
    return { kcal: 35, prot: 2.5, carb: 6, grasa: 0.4, fibra: 2.8,
      tags: ["Almuerzo", "Cena", "Bajo en Sodio", "Sin Gluten", "Baja Densidad Calórica", "Alta Saciedad"] };
  }

  // ── Frutas ────────────────────────────────────────────────────────────────
  if (
    n.includes("plátano") || n.includes("platano") || n.includes("manzana") ||
    n.includes("fresa") || n.includes("papaya") || n.includes("maracuyá") ||
    n.includes("maracuya") || n.includes("piña") || n.includes("pina")
  ) {
    return { kcal: 60, prot: 0.8, carb: 15, grasa: 0.2, fibra: 2.2,
      tags: ["Desayuno", "Media Mañana", "Media Tarde", "Baja Densidad Calórica"] };
  }

  // ── Default inteligente ───────────────────────────────────────────────────
  // TODO: Aquí va la llamada real a OpenAI/Gemini cuando se active:
  // const res = await fetch('/api/ai-macros', { method:'POST', body: JSON.stringify({ nombre: nombreAlimento }) });
  return { kcal: 100, prot: 10, carb: 10, grasa: 5, fibra: 1, tags: ["General"] };
}
