'use server';

import { generateObject } from 'ai';
import { google } from '@ai-sdk/google';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';

// Instancia global de Prisma (Evita sobrecargar la BD en desarrollo)
const prisma = (global as any).prisma || new PrismaClient();
if (process.env.NODE_ENV === 'development') (global as any).prisma = prisma;

const swapSchema = z.object({
    opciones: z.array(z.object({
        nombre: z.string().describe("Alimento peruano"),
        // 🌟 Aceptamos números o texto para evitar que Zod colapse
        cantidad: z.union([z.number(), z.string()]),
        unidad: z.string().describe("Medida casera (ej: taza, unidad, rebanada)"),
        razon_nutricional: z.string().describe("Razón corta, MÁXIMO 10 PALABRAS.")
    })).length(3)
});

export async function generarOpcionesSwapAction(
    alimentoOriginal: string,
    cantidadOriginal: string | number,
    unidadOriginal: string,
    busquedaPersonalizada?: string
) {
    try {
        // 1. CREAMOS LA LLAVE DEL CACHÉ
        const rawKey = `${cantidadOriginal}-${unidadOriginal}-${alimentoOriginal}-${busquedaPersonalizada || 'auto'}`;
        const queryKey = rawKey.toLowerCase().trim().replace(/[^a-z0-9-]/g, '-');

        // 2. BUSCAMOS EN SUPABASE PRIMERO
        const cacheHit = await prisma.swapCache.findUnique({
            where: { queryKey }
        });

        if (cacheHit) {
            console.log(`⚡ CACHÉ HIT [${queryKey}]: Respuesta instantánea desde Supabase`);
            return { success: true, data: JSON.parse(cacheHit.resultadoJSON) };
        }

        // 3. SI NO HAY CACHÉ, CONSULTAMOS A LA IA
        console.log(`🐌 CACHÉ MISS [${queryKey}]: Generando nueva data con IA...`);
        const systemPrompt = `Eres un sistema nutricional peruano ultra-rápido.
Tu ÚNICA tarea es devolver un JSON con 3 opciones de reemplazo isocalórico para el alimento dado.
REGLAS ESTRICTAS:
1. Responde DIRECTAMENTE con el JSON.
2. Usa alimentos peruanos comunes.
3. Las justificaciones deben ser cortas (máx 10 palabras).
4. Precisión matemática inmediata.`;

        const userPrompt = busquedaPersonalizada
            ? `Cambia "${cantidadOriginal} ${unidadOriginal} de ${alimentoOriginal}" por variantes de "${busquedaPersonalizada}". Mismos macros.`
            : `Dame 3 opciones de intercambio para "${cantidadOriginal} ${unidadOriginal} de ${alimentoOriginal}". Mismos macros.`;

        const { object } = await generateObject({
            model: google('gemini-2.5-flash'),
            system: systemPrompt,
            prompt: userPrompt,
            schema: swapSchema,
            temperature: 0.1,
        });

        // 4. GUARDAMOS EN SUPABASE PARA LA PRÓXIMA VEZ
        if (object && object.opciones) {
            await prisma.swapCache.create({
                data: {
                    queryKey,
                    resultadoJSON: JSON.stringify(object.opciones)
                }
            });
            console.log(`💾 GUARDADO EN CACHÉ: [${queryKey}] almacenado en Supabase.`);
        }

        return { success: true, data: object.opciones };
    } catch (error) {
        console.error("Error en SWAP IA:", error);
        return { success: false, error: "Error calculando equivalencias." };
    }
}
