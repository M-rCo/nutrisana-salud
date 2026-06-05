"use server";

import type { EjercicioAsignadoIA } from "@/types";

export async function generarRutinaIA(pacienteId: string, plantillaId: string): Promise<EjercicioAsignadoIA[]> {
  // Simularemos la respuesta de la IA o lógica de negocio temporalmente
  return [
    {
      ejercicioId: "1",
      nombre: "Sentadilla Libre",
      series: 3,
      reps: 12,
      notasFisioterapeuta: "Mantener la espalda recta."
    },
    {
      ejercicioId: "2",
      nombre: "Flexiones de pecho",
      series: 3,
      reps: 10,
      notasFisioterapeuta: "Bajar hasta que el pecho toque el suelo."
    }
  ];
}
