'use server';

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// =========================================================================
// MÓDULO DE ACCIONES DE DATOS Y PLANTILLAS
// =========================================================================

export async function crearPlantillaBase(datos: { nombrePlantilla: string; objetivoIdeal: string }) {
  try {
    const nuevaPlantilla = await prisma.plantillaBase.create({
      data: {
        nombrePlantilla: datos.nombrePlantilla,
        objetivoIdeal: datos.objetivoIdeal,
      }
    });
    return { success: true, data: nuevaPlantilla };
  } catch (error: any) {
    console.error("Error al crear plantilla base:", error);
    return { success: false, error: error.message || "Error al crear la plantilla" };
  }
}

export async function obtenerPacientesSelect() {
  try {
    const pacientes = await prisma.paciente.findMany({
      select: { id: true, nombre: true },
      orderBy: { nombre: 'asc' }
    });
    const mapped = pacientes.map(p => ({
      id: p.id,
      nombreCompleto: p.nombre
    }));
    return { success: true, data: mapped };
  } catch (error: any) {
    console.error("Error al obtener pacientes select:", error);
    return { success: false, data: [] };
  }
}

export async function obtenerPlantillasSelect() {
  try {
    const plantillas = await prisma.plantillaBase.findMany({
      select: { id: true, nombrePlantilla: true },
      orderBy: { nombrePlantilla: 'asc' }
    });
    return { success: true, data: plantillas };
  } catch (error: any) {
    console.error("Error al obtener plantillas select:", error);
    return { success: false, data: [] };
  }
}
