"use server";

import { GoogleGenerativeAI } from '@google/generative-ai';
import { z } from 'zod';
import { cookies } from 'next/headers';
import { jwtVerify } from 'jose';
import { revalidatePath } from 'next/cache';
import { PrismaClient } from '@prisma/client';
import { createClient } from '@supabase/supabase-js';

const prisma = new PrismaClient();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

const supabaseAdmin = {
  get storage() {
    return createClient(supabaseUrl, supabaseServiceRoleKey || 'dummy', {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    }).storage;
  }
};

async function getAuthenticatedUserId(): Promise<string> {
  const cookieStore = await cookies();
  const token = cookieStore.get('nutrisana_session')?.value;
  
  if (!token) {
    throw new Error('Unauthorized');
  }

  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET!);
    const { payload } = await jwtVerify(token, secret);
    
    const userId = payload.sub || payload.id;
    if (!userId) throw new Error('Invalid token payload');
    
    return String(userId);
  } catch (error) {
    console.error("[Auth] Token verification failed:", error);
    throw new Error("Unauthorized");
  }
}
// ─────────────────────────────────────────────────────────────────────────────
// 1. ESQUEMA DE VALIDACIÓN (ZOD)
// ─────────────────────────────────────────────────────────────────────────────
const BalanzaDataSchema = z.object({
  datos_generales: z.object({
    fecha_examen:                z.string().nullable().optional(),
    modelo_balanza:              z.string().optional(),
    peso_kg:                     z.number().nullable(),
    talla_cm:                    z.number().nullable(),
    grasa_total_porcentaje:      z.number().nullable(),
    masa_musculoesqueletica_kg:  z.number().nullable(),
    grasa_visceral_nivel:        z.number().nullable(),
    agua_corporal_litros:        z.number().nullable(),
    angulo_fase:                 z.number().nullable().optional(),
    agua_intracelular:           z.number().nullable().optional(),
    agua_extracelular:           z.number().nullable().optional(),
    tasa_metabolica_basal:       z.number().nullable().optional(),
  }),
  analisis_segmental: z.object({
    tronco:          z.object({ magro_kg: z.number().nullable(), magro_ideal_pct: z.number().nullable() }).optional(),
    brazo_derecho:   z.object({ magro_kg: z.number().nullable(), magro_ideal_pct: z.number().nullable() }).optional(),
    brazo_izquierdo: z.object({ magro_kg: z.number().nullable(), magro_ideal_pct: z.number().nullable() }).optional(),
    pierna_derecha:  z.object({ magro_kg: z.number().nullable(), magro_ideal_pct: z.number().nullable() }).optional(),
    pierna_izquierda:z.object({ magro_kg: z.number().nullable(), magro_ideal_pct: z.number().nullable() }).optional(),
  }).optional(),
  grasaSegmental: z.object({
    brazoDerGrasaKg: z.number().nullable().optional(), brazoDerGrasaPct: z.number().nullable().optional(),
    brazoIzqGrasaKg: z.number().nullable().optional(), brazoIzqGrasaPct: z.number().nullable().optional(),
    troncoGrasaKg: z.number().nullable().optional(),   troncoGrasaPct: z.number().nullable().optional(),
    piernaDerGrasaKg: z.number().nullable().optional(), piernaDerGrasaPct: z.number().nullable().optional(),
    piernaIzqGrasaKg: z.number().nullable().optional(), piernaIzqGrasaPct: z.number().nullable().optional(),
  }).optional(),
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. VALIDACIÓN DE MAGIC BYTES (Firma Binaria Real del Archivo)
//
// No confiamos en file.type ni en la extensión.
// Leemos los primeros bytes del buffer y los comparamos con las firmas reales:
//
//   PDF  → 25 50 44 46  (%PDF)
//   JPEG → FF D8 FF
//   PNG  → 89 50 4E 47 0D 0A 1A 0A
//
// Si los bytes no coinciden con ningún formato permitido, se rechaza el archivo
// ANTES de enviarlo a la API de Gemini.
// ─────────────────────────────────────────────────────────────────────────────
type MimeResult = { mimeType: 'application/pdf' | 'image/jpeg' | 'image/png' };

function validarMagicBytes(buffer: Buffer): MimeResult {
  // PDF: 25 50 44 46
  if (
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46
  ) {
    return { mimeType: 'application/pdf' };
  }

  // JPEG: FF D8 FF
  if (
    buffer[0] === 0xFF &&
    buffer[1] === 0xD8 &&
    buffer[2] === 0xFF
  ) {
    return { mimeType: 'image/jpeg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4E &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0D &&
    buffer[5] === 0x0A &&
    buffer[6] === 0x1A &&
    buffer[7] === 0x0A
  ) {
    return { mimeType: 'image/png' };
  }

  // Formato no reconocido → rechazar antes de procesar
  throw new Error(
    'Archivo inválido o corrupto. Solo se permiten documentos PDF, JPEG o PNG.'
  );
}

const MAX_FILE_SIZE = 4 * 1024 * 1024; // 4 MB

// ─────────────────────────────────────────────────────────────────────────────
// 3. SERVER ACTION PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
export async function extraerDatosBalanzaAction(formData: FormData) {
  try {

    // ── SEC-01: Verificación de sesión ─────────────────────────────────────
    try {
      await getAuthenticatedUserId();
    } catch (e) {
      return { success: false, error: 'No autorizado. Por favor, inicia sesión.' };
    }

    // ── Validación de presencia del archivo ────────────────────────────────
    const file = formData.get('file') as File;
    if (!file) {
      return { success: false, error: 'No se proporcionó ningún archivo.' };
    }

    // ── Validación de tamaño (antes de leer el buffer completo) ───────────
    if (file.size > MAX_FILE_SIZE) {
      return {
        success: false,
        error: 'El archivo excede el límite de 4 MB. Por favor, sube un archivo más ligero.',
      };
    }

    // ── Leer buffer completo ───────────────────────────────────────────────
    const arrayBuffer = await file.arrayBuffer();
    const fileBuffer  = Buffer.from(arrayBuffer);

    // ── SEC — Validación de Magic Bytes (firma binaria real) ──────────────
    // Se resuelve ANTES de enviar cualquier dato a la API de Gemini.
    // Un archivo malicioso con extensión .pdf pero contenido EXE/HTML será
    // rechazado aquí por no tener la firma binaria esperada.
    const { mimeType } = validarMagicBytes(fileBuffer);

    const pacienteId = formData.get('pacienteId') as string | null;
    const base64Data = fileBuffer.toString('base64');

    // ── Inicialización del cliente Gemini ─────────────────────────────────
    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY || '';
    if (!apiKey) {
      throw new Error('Clave API de Google no configurada en variables de entorno.');
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      generationConfig: { responseMimeType: 'application/json' },
    });

    // ── Prompt de extracción OCR ───────────────────────────────────────────
    const prompt = `Eres un analizador de datos biométricos clínicos de alta precisión. Eres un experto en lectura clínica de informes InBody. Tu única tarea es extraer valores numéricos de imágenes o PDFs de reportes de composición corporal (InBody 120, InBody 770s, Tanita BC 568) y devolverlos ESTRICTAMENTE en formato JSON válido que coincida con esta estructura:
{
  "datos_generales": {
    "modelo_balanza": "string",
    "peso_kg": numero,
    "talla_cm": numero,
    "grasa_total_porcentaje": numero,
    "masa_musculoesqueletica_kg": numero,
    "grasa_visceral_nivel": numero,
    "agua_corporal_litros": numero,
    "angulo_fase": numero,
    "agua_intracelular": numero,
    "agua_extracelular": numero,
    "tasa_metabolica_basal": numero,
    "fecha_examen": "string"
  },
  "analisis_segmental": {
    "tronco":          { "magro_kg": numero, "magro_ideal_pct": numero },
    "brazo_derecho":   { "magro_kg": numero, "magro_ideal_pct": numero },
    "brazo_izquierdo": { "magro_kg": numero, "magro_ideal_pct": numero },
    "pierna_derecha":  { "magro_kg": numero, "magro_ideal_pct": numero },
    "pierna_izquierda":{ "magro_kg": numero, "magro_ideal_pct": numero }
  },
  "grasaSegmental": {
    "brazoDerGrasaKg": numero,
    "brazoDerGrasaPct": numero,
    "brazoIzqGrasaKg": numero,
    "brazoIzqGrasaPct": numero,
    "troncoGrasaKg": numero,
    "troncoGrasaPct": numero,
    "piernaDerGrasaKg": numero,
    "piernaDerGrasaPct": numero,
    "piernaIzqGrasaKg": numero,
    "piernaIzqGrasaPct": numero
  }
}

Instrucciones Críticas:
1. Detecta el modelo (ej. InBody 770S) y guárdalo en 'modelo_balanza'. Si no existe, usa 'Desconocida'.
2. Si es 770S, extrae el Área de Grasa Visceral en cm2 (grasa_visceral_nivel), el Ángulo de Fase (angulo_fase) y las Aguas (agua_intracelular, agua_extracelular).
2.5. Extrae obligatoriamente la fecha del examen/medición y devuélvela en 'fecha_examen' usando estrictamente el formato YYYY-MM-DD. Si no hay fecha, usa null.
3. Extrae siempre el Análisis de Magro Segmental (kg y %) de la tabla correspondiente y ponlo en 'analisis_segmental'.
3.5. OBLIGATORIO: Extrae también la tabla de "Análisis de Grasa Segmental". Mapea los valores de Kg y % a la estructura de "grasaSegmental" (brazoDerGrasaKg, brazoDerGrasaPct, brazoIzqGrasaKg, brazoIzqGrasaPct, troncoGrasaKg, troncoGrasaPct, piernaDerGrasaKg, piernaDerGrasaPct, piernaIzqGrasaKg, piernaIzqGrasaPct).
4. Omite unidades (elimina "kg", "L", "%", "cm").
5. Usa punto (.) para decimales, nunca comas (,).
6. Si un dato no aparece, pon null explícitamente.
7. Tu respuesta debe ser SOLO JSON puro, sin bloques (\`\`\`json) ni texto adicional.
8. Extrae también la Tasa Metabólica Basal: puede aparecer como 'Tasa metabólica basal', 'Metabolismo Basal (kcal)', 'BMR' o 'Basal Metabolic Rate' en la sección de Parámetros de Investigación o Datos de Referencia. Devuélvelo como número entero en el campo 'tasa_metabolica_basal'.`;

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: base64Data,
          mimeType, // ← tipo verificado por magic bytes, no por file.type
        },
      },
    ]);

    const textResponse = result.response.text();

    // ── Limpieza de posibles bloques Markdown de la IA ────────────────────
    const cleanJson = textResponse
      .replace(/```json/g, '')
      .replace(/```/g, '')
      .trim();
    // ── Parseo + Validación con Zod ────────────────────────────────────────
    const rawObject       = JSON.parse(cleanJson);
    const validatedObject = BalanzaDataSchema.parse(rawObject);

    // ── LÓGICA DE SUBIDA A SUPABASE & PRISMA (UPLOAD ONCE, USE TWICE) ───────
    let documentoExistente = false;
    let urlDocumento = undefined;
    const fechaExamen = validatedObject.datos_generales.fecha_examen;
    
    // Solo subimos automáticamente si ya hay pacienteId (Modo Edición)
    if (pacienteId && fechaExamen) {
      const paciente = await prisma.paciente.findUnique({ where: { id: pacienteId }, select: { nombre: true, sedePrimaria: true } });
      const nombreLimpio = paciente?.nombre ? paciente.nombre.trim().replace(/\s+/g, '_') : 'Paciente';
      
      let tipoMaquina = "InBody";
      if (paciente?.sedePrimaria === "SAN_MIGUEL") tipoMaquina = "InBody 120";
      else if (paciente?.sedePrimaria === "SAN_BORJA") tipoMaquina = "InBody 770S";
      else if (paciente?.sedePrimaria === "LOS_OLIVOS") tipoMaquina = "Tanita";
      
      const nuevoNombre = `${tipoMaquina.replace(/\s+/g, '_')}_${nombreLimpio}_${fechaExamen}.pdf`;
      
      // 1. Prevención de duplicados
      const docDuplicado = await prisma.documento.findFirst({
        where: { pacienteId, OR: [{ nombre: nuevoNombre }, { fecha: new Date(fechaExamen) }] }
      });
      
      if (docDuplicado) {
        documentoExistente = true;
      } else {
        // 2. Subir a Supabase Storage usando buffer
        try {
          const { data: uploadData, error: uploadError } = await supabaseAdmin.storage
            .from('expedientes-clinicos')
            .upload(`${pacienteId}/${nuevoNombre}`, fileBuffer, {
               contentType: mimeType,
               upsert: false
            });
            
          if (uploadError) {
            console.error("🔥 ERROR SUPABASE:", uploadError);
            throw new Error(`Fallo al subir a Storage: ${uploadError.message}`);
          }
            
          if (uploadData) {
            urlDocumento = uploadData.path;
            
            try {
              await prisma.documento.create({
                data: {
                  pacienteId,
                  nombre: nuevoNombre,
                  url: urlDocumento,
                  categoria: tipoMaquina,
                  fecha: new Date(fechaExamen)
                }
              });
              
              revalidatePath('/', 'layout');
            } catch (prismaError) {
              console.error("🔥 ERROR PRISMA:", prismaError);
              throw new Error("Fallo al guardar en base de datos.");
            }
          }
        } catch (storageError: any) {
          console.error("🔥 ERROR GENERAL STORAGE:", storageError);
          throw new Error(storageError.message || "Error desconocido al procesar el archivo en Storage.");
        }
      }
    }

    return { 
      success: true, 
      data: validatedObject, 
      documentoExistente, 
      fileNameGenerado: fechaExamen ? `InBody_${fechaExamen}.pdf` : null 
    };

  } catch (error: any) {
    // SEC-05: Mensajes de error controlados — sin stack traces al cliente.
    // Errores de negocio (magic bytes, tamaño, auth) son descriptivos.
    // Errores internos (Gemini, JSON, Zod) son genéricos.
    const knownErrors = [
      'No autorizado',
      'No se proporcionó',
      'excede el límite',
      'inválido o corrupto',
    ];

    const isKnownError = knownErrors.some(msg => error.message?.includes(msg));

    return {
      success: false,
      error: isKnownError
        ? error.message
        : 'Error interno al procesar el documento clínico. Por favor, intenta de nuevo.',
    };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. SERVER ACTION PARA SUBIR DOCUMENTOS (Post-Creación de Paciente)
// ─────────────────────────────────────────────────────────────────────────────
export async function subirDocumentoClinicoAction(formData: FormData) {
  try {
    await getAuthenticatedUserId();
    
    const pacienteId = formData.get('pacienteId') as string;
    const fechaExamen = formData.get('fecha_examen') as string;
    const file = formData.get('file') as File;
    
    if (!pacienteId || !file) {
      return { success: false, error: "Datos insuficientes para subir documento." };
    }
    
    const arrayBuffer = await file.arrayBuffer();
    const fileBuffer  = Buffer.from(arrayBuffer);
    const { mimeType } = validarMagicBytes(fileBuffer);
    
    // Nombre inteligente fallback
    const timestamp = new Date().toISOString().split('T')[0];
    const nuevoNombre = fechaExamen ? `InBody_${fechaExamen}.pdf` : `Documento_Clinico_${timestamp}.pdf`;
    
    // Prevención de duplicados
    const docDuplicado = await prisma.documento.findFirst({
      where: { pacienteId, nombre: nuevoNombre }
    });
    
    if (docDuplicado) {
      return { success: true, warning: "El documento ya existe en el expediente.", documentoExistente: true };
    }
    
    // Subir a Supabase
    const { data: uploadData, error: uploadError } = await supabaseAdmin.storage
      .from('expedientes-clinicos')
      .upload(`${pacienteId}/${nuevoNombre}`, fileBuffer, {
         contentType: mimeType,
         upsert: false
      });
      
    if (uploadError) {
      throw new Error(`Error de storage: ${uploadError.message}`);
    }
    
    // Registrar en Prisma
    await prisma.documento.create({
      data: {
        pacienteId,
        nombre: nuevoNombre,
        url: uploadData.path,
        categoria: "Análisis de Composición Corporal",
        fecha: fechaExamen ? new Date(fechaExamen) : new Date()
      }
    });
    
    return { success: true, message: "Documento subido y registrado exitosamente." };
    
  } catch (err: any) {
    console.error("Error en subirDocumentoClinicoAction:", err);
    return { success: false, error: err.message || "Error al procesar el archivo." };
  }
}

// -----------------------------------------------------------------------------
// 5. SERVER ACTION PARA GENERAR URL FIRMADA (Descarga Segura)
// -----------------------------------------------------------------------------
export async function generarUrlDescargaAction(rutaArchivo: string, modo: 'ver' | 'descargar' = 'ver', nombreDescarga?: string) {
  try {
    await getAuthenticatedUserId();
    
    if (!rutaArchivo) {
      return { success: false, error: 'Ruta de archivo no proporcionada.' };
    }
    
    const options: any = {};
    if (modo === 'descargar' && nombreDescarga) {
      options.download = nombreDescarga;
    }
    
    const { data, error } = await supabaseAdmin.storage
      .from('expedientes-clinicos')
      .createSignedUrl(rutaArchivo, 3600, options); // 60 minutos
      
    if (error || !data?.signedUrl) {
      throw new Error("Error generando URL firmada: " + (error?.message || 'Desconocido'));
    }
    
    return { success: true, url: data.signedUrl };
  } catch (err: any) {
    console.error('Error en generarUrlDescargaAction:', err);
    return { success: false, error: err.message || 'No se pudo generar la URL.' };
  }
}

// -----------------------------------------------------------------------------
// 6. SERVER ACTION PARA CARGA MANUAL (HISTÓRICO)
// -----------------------------------------------------------------------------
export async function subirDocumentoManualAction(formData: FormData) {
  try {
    await getAuthenticatedUserId();

    const file = formData.get('file') as File;
    const pacienteId = formData.get('pacienteId') as string;
    const nombrePaciente = formData.get('nombrePaciente') as string;
    const tipoDocumento = formData.get('tipoDocumento') as string;
    const fechaHistorica = formData.get('fechaHistorica') as string; // YYYY-MM-DD

    if (!file || !pacienteId || !nombrePaciente || !tipoDocumento || !fechaHistorica) {
      return { success: false, error: "Faltan datos obligatorios para la carga manual." };
    }

    if (file.size > MAX_FILE_SIZE) {
      return { success: false, error: 'El archivo excede el límite de 4 MB.' };
    }

    const arrayBuffer = await file.arrayBuffer();
    const fileBuffer = Buffer.from(arrayBuffer);

    // Formatear Nombre
    const tipoLimpio = tipoDocumento.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, '_');
    const pacienteLimpio = nombrePaciente.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, '_');
    const ext = file.name.includes('.') ? file.name.split('.').pop() : 'pdf';
    
    const nuevoNombre = `${tipoLimpio}_${pacienteLimpio}_${fechaHistorica}.${ext}`;

    // 1. Subir a Supabase
    const { data: uploadData, error: uploadError } = await supabaseAdmin.storage
      .from('expedientes-clinicos')
      .upload(`${pacienteId}/${nuevoNombre}`, fileBuffer, {
         contentType: file.type || 'application/pdf',
         upsert: false
      });

    if (uploadError) {
      console.error("🔥 ERROR SUPABASE (MANUAL):", uploadError);
      throw new Error(`Fallo al subir a Storage: ${uploadError.message}`);
    }

    if (!uploadData) {
      throw new Error("No se devolvió path desde Storage.");
    }

    // 2. Guardar en Prisma
    try {
      await prisma.documento.create({
        data: {
          pacienteId,
          nombre: nuevoNombre,
          url: uploadData.path,
          categoria: tipoDocumento,
          fecha: new Date(fechaHistorica)
        }
      });
      
      revalidatePath('/', 'layout');
      return { success: true, message: "Documento histórico guardado correctamente." };
    } catch (prismaError) {
      console.error("🔥 ERROR PRISMA (MANUAL):", prismaError);
      throw new Error("Fallo al guardar registro histórico en BD.");
    }
    
  } catch (err: any) {
    console.error("Error en subirDocumentoManualAction:", err);
    return { success: false, error: err.message || "Error al subir documento histórico." };
  }
}

// -----------------------------------------------------------------------------
// 7. SERVER ACTION PARA ELIMINACIÓN DE DOCUMENTOS (CRUD)
// -----------------------------------------------------------------------------
export async function eliminarDocumentoAction(documentoId: string, urlPath: string) {
  try {
    await getAuthenticatedUserId();

    if (!documentoId || !urlPath) {
      return { success: false, error: 'Datos insuficientes para eliminar el documento.' };
    }

    // 1. Destruir archivo en Supabase Storage
    const { error: storageError } = await supabaseAdmin.storage
      .from('expedientes-clinicos')
      .remove([urlPath]);

    if (storageError) {
      console.error("🔥 ERROR SUPABASE AL ELIMINAR:", storageError);
      throw new Error(`No se pudo eliminar el archivo físico: ${storageError.message}`);
    }

    // 2. Borrar registro de Prisma
    await prisma.documento.delete({
      where: { id: documentoId }
    });

    revalidatePath('/', 'layout');
    return { success: true, message: 'Documento eliminado correctamente.' };

  } catch (error: any) {
    console.error('Error en eliminarDocumentoAction:', error);
    return { success: false, error: error.message || 'Error al eliminar el documento.' };
  }
}
