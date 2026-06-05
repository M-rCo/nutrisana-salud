// src/lib/dietEngine.ts
import { generateObject } from 'ai';
import { google } from '@ai-sdk/google';
import { DietOutputSchema, DietOutput } from '../services/dietEngineValidator';
import { Paciente } from '../types';

export type CategoriaAlimento = 'Proteina' | 'Carbohidrato' | 'Grasa' | 'Vegetal' | 'Bebida';

export interface FoodBase {
  id: string;
  name: string;
  categoria: CategoriaAlimento;
  tiemposComida: string[]; // Desayuno, Media_Manana, Almuerzo, Media_Tarde, Cena
  kcal: number; // kcal por cada 100g
  prot: number;
  carb: number;
  fat: number;
  tags: string[];
}

// 1. BASE DE DATOS DE INGREDIENTES (Valores por cada 100g)
export const foodDatabase: FoodBase[] = [
  // ==========================================
  // 🍳 DESAYUNOS Y CENAS (Proteínas y Preparaciones)
  // ==========================================
  { id: 'd1', name: 'Huevos revueltos o en tortilla con Espinaca', categoria: 'Proteina', tiemposComida: ['Desayuno', 'Cena'], kcal: 155, prot: 13, carb: 2, fat: 11, tags: ['Huevo', 'Espinaca'] },
  { id: 'd2', name: 'Huevos sancochados', categoria: 'Proteina', tiemposComida: ['Desayuno', 'Media_Manana', 'Cena', 'Media_Tarde'], kcal: 155, prot: 13, carb: 1, fat: 11, tags: ['Huevo'] },
  { id: 'd3', name: 'Omelette de Champiñones o Zanahoria rallada', categoria: 'Proteina', tiemposComida: ['Desayuno', 'Cena'], kcal: 165, prot: 14, carb: 3, fat: 11, tags: ['Huevo', 'Champiñon', 'Zanahoria'] },
  { id: 'd4', name: 'Soufflé o Torreja de verduras (huevo + salvado)', categoria: 'Proteina', tiemposComida: ['Desayuno', 'Cena'], kcal: 140, prot: 12, carb: 5, fat: 8, tags: ['Huevo', 'Verduras'] },
  { id: 'd5', name: 'Crema de verduras casera (champiñón/zanahoria + queso)', categoria: 'Proteina', tiemposComida: ['Cena'], kcal: 180, prot: 10, carb: 15, fat: 5, tags: ['Sopa', 'Verduras', 'Queso'] },
  { id: 'd6', name: 'Yogurt Griego natural (sin azúcar)', categoria: 'Proteina', tiemposComida: ['Desayuno', 'Media_Manana', 'Media_Tarde', 'Cena'], kcal: 59, prot: 10, carb: 4, fat: 0, tags: ['Lacteo', 'Yogurt'] },
  { id: 'd7', name: 'Yogurt bebible descremado', categoria: 'Proteina', tiemposComida: ['Media_Manana', 'Media_Tarde'], kcal: 45, prot: 4, carb: 6, fat: 0.5, tags: ['Lacteo', 'Yogurt'] },
  { id: 'd8', name: 'Queso fresco light / descremado', categoria: 'Proteina', tiemposComida: ['Desayuno', 'Cena', 'Media_Manana'], kcal: 85, prot: 12, carb: 2, fat: 3, tags: ['Lacteo', 'Queso'] },
  { id: 'd9', name: 'Queso de cabra o Ricota/Cottage', categoria: 'Proteina', tiemposComida: ['Desayuno', 'Cena'], kcal: 98, prot: 11, carb: 3, fat: 4, tags: ['Lacteo', 'Queso'] },
  { id: 'd10', name: 'Leche fresca descremada / light', categoria: 'Proteina', tiemposComida: ['Desayuno', 'Media_Manana'], kcal: 35, prot: 3.5, carb: 5, fat: 0, tags: ['Lacteo', 'Leche'] },
  { id: 'd11', name: 'Atún en filete (al agua) con limón o cebolla', categoria: 'Proteina', tiemposComida: ['Desayuno', 'Cena'], kcal: 110, prot: 24, carb: 0, fat: 1, tags: ['Pescado', 'Atun'] },
  { id: 'd12', name: 'Sardinas en agua', categoria: 'Proteina', tiemposComida: ['Desayuno', 'Cena'], kcal: 130, prot: 20, carb: 0, fat: 5, tags: ['Pescado', 'Sardina'] },
  { id: 'd13', name: 'Pollo deshilachado o Jamón de Pavita', categoria: 'Proteina', tiemposComida: ['Desayuno', 'Cena'], kcal: 165, prot: 31, carb: 0, fat: 3.6, tags: ['Pollo', 'Pavo'] },

  // ==========================================
  // 🍗 ALMUERZOS Y CENAS (Platos Fuertes)
  // ==========================================
  { id: 'p1', name: 'Pollo al Sillao', categoria: 'Proteina', tiemposComida: ['Almuerzo', 'Cena'], kcal: 170, prot: 30, carb: 5, fat: 4, tags: ['Pollo', 'Soya'] },
  { id: 'p2', name: 'Pollo a la Olla / Al horno', categoria: 'Proteina', tiemposComida: ['Almuerzo', 'Cena'], kcal: 165, prot: 31, carb: 2, fat: 4, tags: ['Pollo'] },
  { id: 'p3', name: 'Pollo a la Mostaza o a la Naranja', categoria: 'Proteina', tiemposComida: ['Almuerzo', 'Cena'], kcal: 175, prot: 30, carb: 3, fat: 5, tags: ['Pollo'] },
  { id: 'p4', name: 'Pollo a la Norteña (con culantro) o Seco de Pollo', categoria: 'Proteina', tiemposComida: ['Almuerzo'], kcal: 180, prot: 29, carb: 4, fat: 5, tags: ['Pollo', 'Culantro'] },
  { id: 'p5', name: 'Pechuga de Pollo a la Plancha o Salteada', categoria: 'Proteina', tiemposComida: ['Almuerzo', 'Cena'], kcal: 165, prot: 31, carb: 0, fat: 3.6, tags: ['Pollo'] },
  { id: 'p6', name: 'Pollo a la Suprema (Empanizado con avena)', categoria: 'Proteina', tiemposComida: ['Almuerzo'], kcal: 220, prot: 28, carb: 12, fat: 6, tags: ['Pollo', 'Avena'] },
  { id: 'p7', name: 'Ají de Pollo (Versión dieta)', categoria: 'Proteina', tiemposComida: ['Almuerzo'], kcal: 210, prot: 28, carb: 8, fat: 7, tags: ['Pollo', 'Aji'] },
  { id: 'p8', name: 'Pescado en Sudado (Bonito, Tilapia o Jurel)', categoria: 'Proteina', tiemposComida: ['Almuerzo', 'Cena'], kcal: 145, prot: 25, carb: 4, fat: 3, tags: ['Pescado', 'Cebolla', 'Tomate'] },
  { id: 'p9', name: 'Pescado al Horno con Limón o Finas Hierbas', categoria: 'Proteina', tiemposComida: ['Almuerzo', 'Cena'], kcal: 135, prot: 26, carb: 1, fat: 2, tags: ['Pescado'] },
  { id: 'p10', name: 'Ceviche de Pescado', categoria: 'Proteina', tiemposComida: ['Almuerzo'], kcal: 125, prot: 24, carb: 5, fat: 1, tags: ['Pescado', 'Limon', 'Cebolla'] },
  { id: 'p11', name: 'Bistec de Res a la Plancha o Parrillada', categoria: 'Proteina', tiemposComida: ['Almuerzo'], kcal: 250, prot: 26, carb: 0, fat: 15, tags: ['Carne', 'Res'] },
  { id: 'p12', name: 'Carne de Res en Seco o Guiso', categoria: 'Proteina', tiemposComida: ['Almuerzo'], kcal: 260, prot: 25, carb: 3, fat: 16, tags: ['Carne', 'Res'] },
  { id: 'p13', name: 'Pavo al Horno / Estofado de Pavita', categoria: 'Proteina', tiemposComida: ['Almuerzo', 'Cena'], kcal: 150, prot: 29, carb: 0, fat: 3, tags: ['Pavo'] },
  { id: 'p14', name: 'Langostinos cocidos', categoria: 'Proteina', tiemposComida: ['Almuerzo', 'Cena'], kcal: 99, prot: 21, carb: 0, fat: 1.5, tags: ['Mariscos', 'Langostinos'] },

  // ==========================================
  // 🍠 CARBOHIDRATOS (De mercado)
  // ==========================================
  { id: 'c1', name: 'Avena en Hojuelas', categoria: 'Carbohidrato', tiemposComida: ['Desayuno', 'Media_Manana'], kcal: 389, prot: 16, carb: 66, fat: 7, tags: ['Avena'] },
  { id: 'c2', name: 'Mugcake casero de Avena o Panqueque de plátano', categoria: 'Carbohidrato', tiemposComida: ['Desayuno'], kcal: 200, prot: 7, carb: 35, fat: 3, tags: ['Avena', 'Huevo', 'Platano'] },
  { id: 'c3', name: 'Pan Pita Integral / Pan Francés', categoria: 'Carbohidrato', tiemposComida: ['Desayuno', 'Cena'], kcal: 250, prot: 9, carb: 45, fat: 3, tags: ['Pan', 'Gluten'] },
  { id: 'c4', name: 'Tostada Integral o Pan de Masa Madre', categoria: 'Carbohidrato', tiemposComida: ['Desayuno', 'Cena'], kcal: 313, prot: 11, carb: 60, fat: 4, tags: ['Pan', 'Tostada'] },
  { id: 'c5', name: 'Tortilla de maíz o trigo (Tipo Wrap)', categoria: 'Carbohidrato', tiemposComida: ['Desayuno', 'Cena'], kcal: 310, prot: 8, carb: 52, fat: 7, tags: ['Pan', 'Wrap'] },
  { id: 'c6', name: 'Galletas de Arroz o Soda integrales', categoria: 'Carbohidrato', tiemposComida: ['Media_Manana', 'Media_Tarde', 'Desayuno', 'Cena'], kcal: 380, prot: 8, carb: 80, fat: 2, tags: ['Snack', 'Galleta'] },
  { id: 'c7', name: 'Salvado de Trigo o Avena', categoria: 'Carbohidrato', tiemposComida: ['Desayuno', 'Media_Manana', 'Cena'], kcal: 216, prot: 15, carb: 64, fat: 4, tags: ['Fibra', 'Trigo'] },
  { id: 'c8', name: 'Arroz Integral o Blanco / Arroz a la Jardinera', categoria: 'Carbohidrato', tiemposComida: ['Almuerzo'], kcal: 130, prot: 2.7, carb: 28, fat: 0.3, tags: ['Arroz'] },
  { id: 'c9', name: 'Quinua Graneada', categoria: 'Carbohidrato', tiemposComida: ['Almuerzo', 'Cena'], kcal: 120, prot: 4, carb: 21, fat: 2, tags: ['Quinua'] },
  { id: 'c10', name: 'Papa Amarilla / Blanca Sancochada o Puré', categoria: 'Carbohidrato', tiemposComida: ['Almuerzo', 'Cena'], kcal: 97, prot: 2, carb: 22, fat: 0, tags: ['Papa'] },
  { id: 'c11', name: 'Camote al Horno o Sancochado', categoria: 'Carbohidrato', tiemposComida: ['Almuerzo', 'Cena'], kcal: 86, prot: 1.6, carb: 20, fat: 0, tags: ['Camote'] },
  { id: 'c12', name: 'Yuca Sancochada', categoria: 'Carbohidrato', tiemposComida: ['Almuerzo', 'Cena'], kcal: 160, prot: 1.4, carb: 38, fat: 0.3, tags: ['Yuca'] },
  { id: 'c13', name: 'Choclo Desgranado', categoria: 'Carbohidrato', tiemposComida: ['Almuerzo'], kcal: 110, prot: 3, carb: 24, fat: 1, tags: ['Choclo', 'Maiz'] },
  { id: 'c14', name: 'Frejoles, Lentejas o Garbanzos cocidos', categoria: 'Carbohidrato', tiemposComida: ['Almuerzo'], kcal: 120, prot: 8, carb: 22, fat: 0.5, tags: ['Menestra'] },
  { id: 'c15', name: 'Fideos Integrales o Clásicos (Tallarines)', categoria: 'Carbohidrato', tiemposComida: ['Almuerzo'], kcal: 140, prot: 5, carb: 29, fat: 1, tags: ['Fideo', 'Pasta', 'Gluten'] },
  { id: 'c16', name: 'Guiso de papa con algas', categoria: 'Carbohidrato', tiemposComida: ['Almuerzo'], kcal: 85, prot: 2, carb: 19, fat: 0, tags: ['Papa', 'Algas'] },
  { id: 'c17', name: 'Kiwicha o Cañihua Pop / Hojuelas', categoria: 'Carbohidrato', tiemposComida: ['Desayuno', 'Media_Manana', 'Media_Tarde', 'Cena'], kcal: 370, prot: 14, carb: 65, fat: 5, tags: ['Cereal', 'Kiwicha'] },

  // ==========================================
  // 🥑 GRASAS SALUDABLES Y SEMILLAS
  // ==========================================
  { id: 'g1', name: 'Palta Fuerte', categoria: 'Grasa', tiemposComida: ['Desayuno', 'Almuerzo', 'Cena'], kcal: 160, prot: 2, carb: 8, fat: 15, tags: ['Palta'] },
  { id: 'g2', name: 'Aceitunas (Botija o Verdes)', categoria: 'Grasa', tiemposComida: ['Desayuno', 'Almuerzo', 'Cena'], kcal: 115, prot: 1, carb: 6, fat: 11, tags: ['Aceituna'] },
  { id: 'g3', name: 'Aceite de Oliva Extra Virgen', categoria: 'Grasa', tiemposComida: ['Almuerzo', 'Cena'], kcal: 884, prot: 0, carb: 0, fat: 100, tags: ['Aceite', 'Oliva'] },
  { id: 'g4', name: 'Almendras o Nueces', categoria: 'Grasa', tiemposComida: ['Media_Manana', 'Media_Tarde', 'Desayuno'], kcal: 579, prot: 21, carb: 21, fat: 49, tags: ['Frutos Secos', 'Almendras', 'Nueces'] },
  { id: 'g5', name: 'Pecanas, Pistachos o Maní', categoria: 'Grasa', tiemposComida: ['Media_Manana', 'Media_Tarde', 'Desayuno'], kcal: 690, prot: 9, carb: 14, fat: 72, tags: ['Frutos Secos', 'Pecanas', 'Mani'] },
  { id: 'g6', name: 'Mantequilla de Maní o Almendras (sin azúcar)', categoria: 'Grasa', tiemposComida: ['Desayuno', 'Media_Tarde'], kcal: 588, prot: 25, carb: 20, fat: 50, tags: ['Mani', 'Mantequilla'] },
  { id: 'g7', name: 'Semillas de Chía, Linaza o Ajonjolí', categoria: 'Grasa', tiemposComida: ['Desayuno', 'Media_Manana', 'Media_Tarde'], kcal: 486, prot: 16, carb: 42, fat: 30, tags: ['Semillas', 'Chia', 'Linaza'] },

  // ==========================================
  // 🥗 VEGETALES Y ENSALADAS (Topados a 150g)
  // ==========================================
  { id: 'v1', name: 'Ensalada Fresca (Lechuga, Pepino, Tomate, Rabanito)', categoria: 'Vegetal', tiemposComida: ['Almuerzo', 'Cena'], kcal: 20, prot: 1, carb: 4, fat: 0, tags: ['Tomate', 'Pepino', 'Lechuga'] },
  { id: 'v2', name: 'Ensalada Fresca (Espinaca, Zanahoria, Apio, Pimiento)', categoria: 'Vegetal', tiemposComida: ['Almuerzo', 'Cena'], kcal: 25, prot: 1.5, carb: 5, fat: 0.2, tags: ['Espinaca', 'Zanahoria', 'Apio'] },
  { id: 'v3', name: 'Verduras Cocidas (Vainita, Brócoli, Beterraga, Zanahoria)', categoria: 'Vegetal', tiemposComida: ['Almuerzo', 'Cena'], kcal: 35, prot: 2, carb: 7, fat: 0, tags: ['Zanahoria', 'Brocoli', 'Vainita'] },
  { id: 'v4', name: 'Verduras Cocidas (Zapallito italiano, Alcachofa, Champiñon)', categoria: 'Vegetal', tiemposComida: ['Almuerzo', 'Cena'], kcal: 30, prot: 2, carb: 5, fat: 0.5, tags: ['Zucchini', 'Champiñon', 'Alcachofa'] },
  { id: 'v5', name: 'Germinados (Alfalfa)', categoria: 'Vegetal', tiemposComida: ['Desayuno', 'Almuerzo'], kcal: 29, prot: 4, carb: 2, fat: 0.7, tags: ['Germinados'] },

  // ==========================================
  // ☕ BEBIDAS Y JUGOS (Fijas)
  // ==========================================
  { id: 'b1', name: 'Infusión (Muña, Menta, Manzanilla, Anís)', categoria: 'Bebida', tiemposComida: ['Desayuno', 'Cena', 'Media_Tarde'], kcal: 0, prot: 0, carb: 0, fat: 0, tags: ['Infusion'] },
  { id: 'b2', name: 'Café pasado sin azúcar', categoria: 'Bebida', tiemposComida: ['Desayuno', 'Media_Manana'], kcal: 2, prot: 0, carb: 0, fat: 0, tags: ['Cafe'] },
  { id: 'b3', name: 'Té Verde o Agua de Jamaica', categoria: 'Bebida', tiemposComida: ['Desayuno', 'Media_Manana', 'Media_Tarde'], kcal: 2, prot: 0, carb: 0, fat: 0, tags: ['Te', 'Jamaica'] },
  { id: 'b4', name: 'Emoliente caliente sin azúcar', categoria: 'Bebida', tiemposComida: ['Desayuno', 'Cena'], kcal: 15, prot: 0, carb: 4, fat: 0, tags: ['Emoliente'] },
  { id: 'b5', name: 'Agua de Piña, Manzana o Canela', categoria: 'Bebida', tiemposComida: ['Almuerzo', 'Media_Tarde', 'Media_Manana'], kcal: 15, prot: 0, carb: 3, fat: 0, tags: ['Refresco'] },
  { id: 'b6', name: 'Refresco de Maracuyá o Chicha (con stevia)', categoria: 'Bebida', tiemposComida: ['Almuerzo'], kcal: 10, prot: 0, carb: 2, fat: 0, tags: ['Refresco'] },
  { id: 'b7', name: 'Jugo Verde (Apio, Piña/Naranja, Espinaca, Kion)', categoria: 'Bebida', tiemposComida: ['Desayuno'], kcal: 45, prot: 1, carb: 10, fat: 0, tags: ['Jugo', 'Verde'] },
  { id: 'b8', name: 'Avena bebible o 7 Semillas (con Cacao/Stevia)', categoria: 'Bebida', tiemposComida: ['Desayuno'], kcal: 70, prot: 2, carb: 12, fat: 1, tags: ['Avena', 'Cacao'] },

  // ==========================================
  // 🍎 POSTRES, SNACKS Y FRUTAS (Topados)
  // ==========================================
  { id: 's1', name: 'Fruta Picada (Papaya, Melón, Piña, Mango)', categoria: 'Carbohidrato', tiemposComida: ['Media_Manana', 'Media_Tarde', 'Desayuno'], kcal: 43, prot: 0.5, carb: 11, fat: 0.1, tags: ['Fruta'] },
  { id: 's2', name: 'Frutos Rojos (Fresas, Arándanos, Aguaymanto, Frambuesa)', categoria: 'Carbohidrato', tiemposComida: ['Media_Manana', 'Media_Tarde', 'Desayuno', 'Cena'], kcal: 45, prot: 0.7, carb: 11, fat: 0.3, tags: ['Fruta'] },
  { id: 's3', name: 'Fruta Entera (Manzana, Pera, Granadilla, Mandarina, Tuna, Uvas, Plátano, Kiwi)', categoria: 'Carbohidrato', tiemposComida: ['Media_Manana', 'Media_Tarde', 'Desayuno'], kcal: 60, prot: 0.5, carb: 15, fat: 0.2, tags: ['Fruta'] },
  { id: 's4', name: 'Gelatina o Flan dieta sin azúcar', categoria: 'Proteina', tiemposComida: ['Media_Manana', 'Media_Tarde'], kcal: 10, prot: 2, carb: 0, fat: 0, tags: ['Gelatina', 'Flan'] }
];

export const mealBlueprints: Record<string, any> = {
  Desayuno: { 
    porcentajeKcal: 0.25, 
    estructura: [
      { cat: 'Bebida', porc: 0, requiredTags: ['Infusion', 'Cafe', 'Emoliente', 'Jugo', 'Verde', 'Avena', 'Cacao', 'Te', 'Jamaica'] },
      { cat: 'Proteina', porc: 0.6 },
      { cat: 'Carbohidrato', porc: 0.4 }
    ] 
  },
  Media_Manana: { 
    porcentajeKcal: 0.10, 
    estructura: [
      { cat: 'Carbohidrato', porc: 0.6, requiredTags: ['Fruta', 'Snack'] },
      { cat: 'Proteina', porc: 0.4, requiredTags: ['Yogurt', 'Gelatina', 'Flan', 'Lacteo'], alternateWith: { cat: 'Grasa', requiredTags: ['Frutos Secos', 'Almendras', 'Pecanas', 'Mani'] } }
    ] 
  },
  Almuerzo: { 
    porcentajeKcal: 0.35, 
    estructura: [
      { cat: 'Bebida', porc: 0, requiredTags: ['Refresco'] },
      { cat: 'Proteina', porc: 0.35 },
      { cat: 'Carbohidrato', porc: 0.45 },
      { cat: 'Vegetal', porc: 0.1 },
      { cat: 'Grasa', porc: 0.1, requiredTags: ['Palta', 'Aceite', 'Oliva', 'Aceituna'] }
    ] 
  },
  Media_Tarde: { 
    porcentajeKcal: 0.10, 
    estructura: [
      { cat: 'Carbohidrato', porc: 0.6, requiredTags: ['Fruta', 'Snack'] },
      { cat: 'Proteina', porc: 0.4, requiredTags: ['Yogurt', 'Gelatina', 'Flan', 'Lacteo'], alternateWith: { cat: 'Grasa', requiredTags: ['Frutos Secos', 'Almendras', 'Pecanas', 'Mani'] } }
    ] 
  },
  Cena: { 
    porcentajeKcal: 0.20, 
    estructura: [
      { cat: 'Bebida', porc: 0, requiredTags: ['Infusion', 'Emoliente'] },
      { cat: 'Proteina', porc: 0.6 },
      { cat: 'Vegetal', porc: 0.25 },
      { cat: 'Grasa', porc: 0.15, requiredTags: ['Palta', 'Aceite', 'Oliva', 'Aceituna'] }
    ] 
  }
};

export interface MealOutput {
  titulo: string;
  hora: string;
  alimentos: {
    id?: string; // ID de la base de datos para intercambios exactos
    nombre: string;
    cantidad: number | string;
    unidad: string;
  }[];
  macros: {
    calorias: number;
    prot: number;
    carb: number;
    gras: number;
  };
  preparacion?: string;
}

/**
 * Motor de Búsqueda de Alimentos
 */
function findOptimalFood(
  categoria: CategoriaAlimento, 
  mealKey: string, 
  exclusions: string[], 
  favorites: string[],
  dayIndex: number = 0,
  requiredTags?: string[]
): FoodBase | null {
  // 1. Filtro de Tiempo y Categoría
  let candidates = foodDatabase.filter(food => 
    food.categoria === categoria && 
    food.tiemposComida.includes(mealKey)
  );

  // 1b. Filtrado por Tags Clínicos (Si se requiere)
  if (requiredTags && requiredTags.length > 0) {
    candidates = candidates.filter(food => 
      food.tags.some(tag => requiredTags.includes(tag))
    );
  }

  // 2. Escudo Clínico (Exclusiones)
  const safeCandidates = candidates.filter(food => 
    !exclusions.some(excl => food.name.toLowerCase().includes(excl.toLowerCase()))
  );

  if (safeCandidates.length === 0) return null;

  // 3. Match de Favoritos (Multiplexación por dayIndex)
  // NOTA: Para Media Mañana/Tarde eliminamos la prioridad de favoritos para forzar rotación con frutas/yogurt
  const isSnackTime = mealKey === 'Media_Manana' || mealKey === 'Media_Tarde';
  const favoriteMatches = isSnackTime ? [] : safeCandidates.filter(food => 
    favorites.some(fav => food.name.toLowerCase().includes(fav.toLowerCase()))
  );
  
  if (favoriteMatches.length > 0) {
    return favoriteMatches[dayIndex % favoriteMatches.length];
  }

  // 4. Rotación por Índice (Evita "El Día de la Marmota" para No-Favoritos)
  return safeCandidates[dayIndex % safeCandidates.length];
}

/**
 * generateMagicDiet: 100% Dynamic Engine
 */
export function generateMagicDiet(
  targetCalories: number, 
  patientExclusions: string[], 
  patientFavorites: string[],
  dayIndex: number = 0
): MealOutput[] {
  
  if (!targetCalories || targetCalories <= 0 || isNaN(targetCalories)) return [];

  const mealTimes: Record<string, string> = {
    Desayuno: "08:00 a.m.",
    Media_Manana: "11:00 a.m.",
    Almuerzo: "01:30 p.m.",
    Media_Tarde: "04:30 p.m.",
    Cena: "08:00 p.m."
  };

  return Object.entries(mealBlueprints).map(([mealKey, blueprint]) => {
    const mealKcalTarget = targetCalories * blueprint.porcentajeKcal;
    
    let totalProt = 0;
    let totalCarb = 0;
    let totalFat = 0;
    let totalKcal = 0;

    const mealFoods = blueprint.estructura.map((spec: any) => {
        // Lógica de Alternancia para Snacks (Proteína vs Grasa)
        let finalCat = spec.cat;
        let finalTags = spec.requiredTags;
        
        if (spec.alternateWith && dayIndex % 2 !== 0) {
          finalCat = spec.alternateWith.cat;
          finalTags = spec.alternateWith.requiredTags;
        }

        const allocatedKcal = mealKcalTarget * spec.porc;
        const food = findOptimalFood(finalCat, mealKey, patientExclusions, patientFavorites, dayIndex, finalTags);

        if (!food) return null;

        let grams = 0;
        let displayAmount: number | string = 0;
        let displayUnit = 'gr';

        // LÓGICA ESPECIAL POR CATEGORÍA
        if (food.categoria === 'Bebida') {
           displayAmount = food.tags.includes('Refresco') ? '1 Vaso' : '1 Taza';
           displayUnit = food.tags.includes('Refresco') ? '(250ml)' : '';
           grams = 0; // No aporta peso matemático en la mayoría de casos
        } else {
           grams = food.kcal === 0 ? 0 : Math.round((allocatedKcal / food.kcal) * 100);
           
            // CAPS ESTRICTOS DE GRAMAJE (Protección contra el "Bosque de Espinacas" y "Empacho de Galletas")
            if (food.categoria === 'Vegetal') {
               // En la cena, el tope es 100g por saciedad/volumen. En almuerzo es 150g.
               const maxVeg = mealKey === 'Cena' ? 100 : 150;
               if (grams > maxVeg) grams = maxVeg;
            }
            
            if (food.categoria === 'Grasa' && grams > 40) grams = 40;
           
           // Nuevos Caps de Snacks y Frutas
           if ((food.tags.includes('Snack') || food.tags.includes('Galleta')) && grams > 30) grams = 30;
           if (food.tags.includes('Fruta') && grams > 150) grams = 150;
           
           // Hotfix: Cap para Gelatina/Flan (Evita porciones de 1kg+)
           if ((food.tags.includes('Gelatina') || food.tags.includes('Flan')) && grams > 250) grams = 250;

           // Hotfix Biológico: Cap para Quesos
           if (food.tags.includes('Queso') && grams > 90) grams = 90;
           
           displayAmount = grams;
           displayUnit = 'gr';
        }

        totalProt += (grams / 100) * food.prot;
        totalCarb += (grams / 100) * food.carb;
        totalFat += (grams / 100) * food.fat;
        totalKcal += (grams / 100) * food.kcal;

        return {
          id: food.id,
          nombre: food.name,
          cantidad: displayAmount,
          unidad: displayUnit
        };
      }).filter((f: any) => f !== null);

    return {
      titulo: mealKey.replace('_', ' '),
      hora: mealTimes[mealKey] || "S/H",
      alimentos: mealFoods,
      macros: {
        calorias: Math.round(totalKcal),
        prot: Number(totalProt.toFixed(1)),
        carb: Number(totalCarb.toFixed(1)),
        gras: Number(totalFat.toFixed(1))
      }
    };
  });
}

/**
 * Cálculos Manuales (Para Modales y Edición)
 */
export function calculateItemMacros(foodId: string, grams: number) {
  const food = foodDatabase.find(f => f.id === foodId);
  if (!food || isNaN(grams)) return { kcal: 0, prot: 0, carb: 0, fat: 0 };
  
  const factor = (Number(grams) || 0) / 100;
  return {
    kcal: Math.round(factor * food.kcal),
    prot: Number((factor * food.prot).toFixed(1)),
    carb: Number((factor * food.carb).toFixed(1)),
    fat: Number((factor * food.fat).toFixed(1)),
  };
}

export function calculateMealMacros(foods: { id?: string, kcal?: number, prot?: number, carb?: number, fat?: number, cantidad: number | string }[]) {
  let totalKcal = 0, totalProt = 0, totalCarb = 0, totalFat = 0;

  foods.forEach(f => {
    if (f.id) {
      const m = calculateItemMacros(f.id, Number(f.cantidad) || 0);
      totalKcal += m.kcal;
      totalProt += m.prot;
      totalCarb += m.carb;
      totalFat += m.fat;
    } else {
      // Para alimentos manuales sin ID
      const grams = Number(f.cantidad) || 0;
      const factor = grams / 100;
      totalKcal += Math.round(factor * (f.kcal || 0));
      totalProt += factor * (f.prot || 0);
      totalCarb += factor * (f.carb || 0);
      totalFat += factor * (f.fat || 0);
    }
  });

  return {
    calorias: Math.round(totalKcal),
    prot: Number(totalProt.toFixed(1)),
    carb: Number(totalCarb.toFixed(1)),
    gras: Number(totalFat.toFixed(1))
  };
}

/**
 * generateMagicDietAI: Motor Híbrido usando Vercel AI SDK (LLM) + Structured Outputs
 */
export async function generateMagicDietAI(
  paciente: Paciente,
  targetCalories: number,
  blockedFoods: string[]
): Promise<DietOutput> {
  const evolucionReciente = (paciente as any)?.citas?.[0]?.evolucion || paciente.datos_clinicos?.evaluaciones?.[0] || {};
  
  const { object } = await generateObject({
    model: google('gemini-2.5-flash'),
    schema: DietOutputSchema,
    system: `Eres una Nutricionista Clínica Experta en la Tabla de Composición de Alimentos Peruanos y el Sistema de Intercambios del MINSA.
Tu matemática nutricional debe basarse ESTRICTAMENTE en estos valores por porción de intercambio:
Cereales/Tubérculos/Menestras: 135 kcal, 5g Prot, 1g Grasa, 25g Carb.
Verduras: 25 kcal, 1g Prot, 0g Grasa, 5g Carb.
Frutas: 55 kcal, 1g Prot, 1g Grasa, 13g Carb.
Lácteos Bajos en Grasa: 65 kcal, 5g Prot, 1g Grasa, 10g Carb.
Carnes/Pescados Bajos en Grasa: 55 kcal, 11g Prot, 1g Grasa, 0g Carb.
Grasas/Aceites/Semillas: 90 kcal, 0g Prot, 10g Grasa, 0g Carb.
Debes devolver la respuesta estrictamente en el formato estructurado solicitado.`,
    prompt: `Genera una dieta para el paciente basándote en la siguiente información:

Calorías objetivo: ${targetCalories} kcal

Métricas InBody del paciente:
${JSON.stringify(evolucionReciente, null, 2)}

PASO 1: Calcula cuántas porciones de cada grupo del MINSA necesita el paciente para alcanzar exactamente las ${targetCalories} kcal.
PASO 2: Traduce esas porciones a ingredientes reales de la gastronomía peruana para armar el menú de 3 días.

REGLA ESTRICTA DE SEGURIDAD CLÍNICA - ALIMENTOS PROHIBIDOS:
No uses bajo ninguna circunstancia los siguientes alimentos bloqueados: 
${blockedFoods.length > 0 ? blockedFoods.join(', ') : 'Ninguno'}

Asegúrate de proporcionar el resumen clínico, análisis corporal, estrategia nutricional, 3 días exactos de menú, y la lista de compras.

REQUISITOS CLÍNICOS OBLIGATORIOS (Deben estar en el JSON generado):
1. En recomendaciones_clinicas: Debes incluir reglas de "Higiene del Sueño (7-8 horas para control de cortisol)" y "Manejo de Alcohol/Sed Social (evitar calorías vacías, preferir vino/destilado corto con agua)".
2. En recomendaciones_cocina o en una sección similar: Debes incluir una "Regla de Equivalencias" (ej. 1 porción de arroz = 1 papa = 1 porción de quinua) para que el paciente sepa cómo reemplazar si le falta un ingrediente.`,
  });

  return object;
}
