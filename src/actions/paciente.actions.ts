"use server";

import { revalidatePath } from "next/cache";
import { PrismaClient } from "@prisma/client";
import { cookies } from "next/headers";
import { jwtVerify } from "jose";
import { z } from "zod";

const prisma = new PrismaClient();

// ─────────────────────────────────────────────────────────────────────────────
// HELPER — Sanitización XSS / PDF Injection (SAST-02)
// ─────────────────────────────────────────────────────────────────────────────
function stripHtml(str: string): string {
  return str
    .replace(/<[^>]*>/g, "")
    .replace(/&[a-z]+;/gi, "")
    .replace(/[\x00-\x1F\x7F]/g, "")
    .trim();
}

// 🌟 NUEVO HELPER: Parsea números de forma segura sin destruir el "0" ni fallar con nulos
const parseFloatSafe = (val: any) => {
  if (val === null || val === undefined || val === "" || String(val).trim() === "") return null;
  // Reemplazamos comas por puntos por si el input de React lo envía así
  const parsed = parseFloat(String(val).replace(',', '.'));
  return isNaN(parsed) ? null : parsed;
};

// ─────────────────────────────────────────────────────────────────────────────
// ESQUEMA ZOD — Validación del payload de paciente (SAST-02)
// ─────────────────────────────────────────────────────────────────────────────
const safeStr = (max = 500) => z.string().max(max).transform(stripHtml).optional();
const safeStrArr = (itemMax = 200, arrMax = 50) => z.array(z.string().max(itemMax).transform(stripHtml)).max(arrMax).optional();

const PacientePayloadSchema = z.object({
  nombre: z.string().min(2).max(200).transform(stripHtml).optional(),
  dni: z.string().max(20).optional().nullable(),
  email: z.string().email().max(254).optional().nullable(),
  telefono: z.string().max(20).optional().nullable(),
  sexo: z.string().max(20).optional(),
  fechaNacimiento: z.union([z.string(), z.date()]).optional(),
  tallaCm: z.number().min(30).max(300).optional(),
  sedePrimaria: z.string().optional(),
  nivelActividad: z.string().optional(),
  nutricionistaId: z.string().optional(),
  redFlags: z.any().optional(),
  planAdquirido: safeStr(200),

  anamnesis: z.object({
    update: z.object({
      objetivo: safeStr(500),
      observaciones: safeStr(2000),
      farmacos: safeStr(1000),
      suplementos: safeStr(1000),
      descansoSueno: safeStr(500),
      hidratacionDiaria: safeStr(200),
      consumoTabaco: safeStr(200),
      consumoAlcohol: safeStr(200),
      estadoHormonal: safeStr(200),
      ritmoDigestivo: safeStr(200),
      patronAnsiedad: safeStr(500),
      nivelEstres: safeStr(200),
      frecuenciaComidas: safeStr(200),
      alimentosTrampa: safeStr(500),
      nivelActividad: safeStr(200),
      entornoEntrenamiento: safeStr(200),
      tipoPaciente: safeStr(50),
      tipoCirugia: safeStr(100),
      usoAnticonceptivos: safeStr(200),
      uso_anticonceptivos: safeStr(200),
      horaAyunas: safeStr(10),
      horaDesayuno: safeStr(10),
      horaMediaManana: safeStr(10),
      horaAlmuerzo: safeStr(10),
      horaMediaTarde: safeStr(10),
      horaCena: safeStr(10),
      textoAyunas: safeStr(1000),
      textoDesayuno: safeStr(1000),
      textoMediaManana: safeStr(1000),
      textoAlmuerzo: safeStr(1000),
      textoMediaTarde: safeStr(1000),
      textoCena: safeStr(1000),
      condiciones: safeStrArr(),
      alergias: safeStrArr(),
      sintomasGastro: safeStrArr(),
      aversiones: safeStrArr(),
      alimentosFav: safeStrArr(),
      actividadesEspecificas: safeStrArr(),
      semanasGestacion: z.number().min(0).max(45).optional().nullable(),
      fechaCirugia: z.union([z.string(), z.date()]).optional().nullable(),
      medicamentos: safeStr(1000),
    }).passthrough().optional(),
    create: z.object({}).passthrough().optional(),
  }).passthrough().optional(),

  citas: z.any().optional(),
  evolucion: z.any().optional(),
});

// ─────────────────────────────────────────────────────────────────────────────
// HELPER DE AUTENTICACIÓN
// ─────────────────────────────────────────────────────────────────────────────
async function getAuthenticatedUserId(): Promise<string> {
  const cookieStore = await cookies();
  const token = cookieStore.get('nutrisana_session')?.value;
  if (!token) throw new Error('Unauthorized');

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
// LECTURA: Lista de pacientes
// ─────────────────────────────────────────────────────────────────────────────
export async function getPacientes() {
  try {
    const userId = await getAuthenticatedUserId();

    try {
      const rescate = await prisma.paciente.updateMany({
        where: { nutricionistaId: { not: userId } },
        data: { nutricionistaId: userId }
      });
      if (rescate.count > 0) {
        revalidatePath('/', 'layout');
      }
    } catch (error) { }

    const usuarioDb = await prisma.usuario.findUnique({
      where: { id: userId },
      select: { rol: true },
    });

    if (!usuarioDb) return { success: true, data: [] };

    const esAdmin = usuarioDb.rol === "ADMIN";
    const pacientes = await prisma.paciente.findMany({
      where: {
        ...(esAdmin ? {} : { nutricionistaId: userId }),
      },
      select: {
        id: true,
        nombre: true,
        dni: true,
        fechaNacimiento: true,
        sedePrimaria: true,
        nutricionista: {
          select: { nombre: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const pacientesConEdad = pacientes.map((paciente: any) => {
      let edad: number | null = null;
      if (paciente.fechaNacimiento) {
        const hoy = new Date();
        const cumpleanos = new Date(paciente.fechaNacimiento);
        edad = hoy.getFullYear() - cumpleanos.getFullYear();
        const m = hoy.getMonth() - cumpleanos.getMonth();
        if (m < 0 || (m === 0 && hoy.getDate() < cumpleanos.getDate())) {
          edad--;
        }
      }
      return {
        id: paciente.id,
        nombre: paciente.nombre,
        dni: paciente.dni || "",
        edad: edad ?? 0,
        sedePrimaria: paciente.sedePrimaria,
        nutricionistaAsignado: paciente.nutricionista?.nombre || "Sin Asignar",
      };
    });
    return { success: true, data: pacientesConEdad };
  } catch (error: any) {
    console.error("🔥 ERROR REAL AL OBTENER PACIENTES:", error);
    return { success: false, error: "Error interno al obtener el directorio." };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// LECTURA: Perfil completo de un paciente
// ─────────────────────────────────────────────────────────────────────────────
export async function getPacienteById(id: string) {
  try {
    const userId = await getAuthenticatedUserId();
    const usuarioDb = await prisma.usuario.findUnique({
      where: { id: userId },
      select: { rol: true },
    });

    const esAdmin = usuarioDb?.rol === "ADMIN";

    const paciente = await prisma.paciente.findFirst({
      where: {
        id: id,
        ...(esAdmin ? {} : { nutricionistaId: userId }),
      },
      include: {
        anamnesis: true,
        evoluciones: {
          orderBy: { fechaControl: "desc" }
        },
        efcaRespuesta: true,
        nutricionista: {
          select: {
            id: true,
            nombre: true,
            email: true,
            rol: true,
          },
        },
        citas: {
          orderBy: { fechaHora: "desc" },
          include: { evolucion: true },
        },
        documentos: {
          orderBy: { fecha: "desc" }
        }
      },
    });

    if (!paciente) {
      return { success: false, error: "Paciente no encontrado." };
    }

    if (paciente.fechaNacimiento) {
      const hoy = new Date();
      const cumpleanos = new Date(paciente.fechaNacimiento);
      let edadCalculada = hoy.getFullYear() - cumpleanos.getFullYear();
      const m = hoy.getMonth() - cumpleanos.getMonth();
      if (m < 0 || (m === 0 && hoy.getDate() < cumpleanos.getDate())) {
        edadCalculada--;
      }
      (paciente as any).edad = edadCalculada;
    } else {
      (paciente as any).edad = null;
    }

    return { success: true, data: paciente };
  } catch (error: any) {
    console.error("[getPacienteById] Error interno:", error);
    return { success: false, error: "Error interno al obtener el expediente." };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// ESCRITURA: Crear paciente nuevo
// ─────────────────────────────────────────────────────────────────────────────
export async function crearPaciente(data: unknown) {
  try {
    const userId = await getAuthenticatedUserId();
    const parseResult = PacientePayloadSchema.safeParse(data);

    if (!parseResult.success) {
      return { success: false, error: 'Datos del paciente inválidos.' };
    }

    const validatedData = parseResult.data as any;
    validatedData.nutricionistaId = userId;

    if (validatedData.anamnesis?.create) {
      const anamnesisPayload = validatedData.anamnesis.create;
      if (anamnesisPayload.alimentosRechazados !== undefined || anamnesisPayload.alimentosAvers !== undefined) {
        anamnesisPayload.aversiones = anamnesisPayload.alimentosAvers || anamnesisPayload.alimentosRechazados;
      }
      delete anamnesisPayload.comidasTrampa;
      delete anamnesisPayload.alimentosRechazados;
      delete anamnesisPayload.alimentosAvers;

      if (Array.isArray(anamnesisPayload.alimentosTrampa)) {
        anamnesisPayload.alimentosTrampa = anamnesisPayload.alimentosTrampa.join(", ");
      }
      if (typeof anamnesisPayload.aversiones === "string") anamnesisPayload.aversiones = [anamnesisPayload.aversiones];
      if (typeof anamnesisPayload.alimentosFav === "string") anamnesisPayload.alimentosFav = [anamnesisPayload.alimentosFav];
      if (typeof anamnesisPayload.actividadesEspecificas === "string") anamnesisPayload.actividadesEspecificas = [anamnesisPayload.actividadesEspecificas];
    }

    const { citas, estado: _estadoIgnorado, ...pacienteData } = validatedData;

    const resultado = await prisma.$transaction(
      async (tx) => {
        const nuevoPaciente = await tx.paciente.create({ data: pacienteData });

        if (citas && citas.create) {
          const citaData = citas.create;
          const { evolucion, ...restoCitaData } = citaData;

          const nuevaCita = await tx.cita.create({
            data: {
              ...restoCitaData,
              paciente: { connect: { id: nuevoPaciente.id } },
            },
          });

          if (evolucion && evolucion.create) {
            const cleanEvolucion: any = {};
            const floatFields = [
              "pesoKg", "porcentajeGrasa", "masaMuscularKg", "grasaVisceral",
              "porcentajeAgua", "edadMetabolica", "tmbCalculada", "getCalculado",
              "cinturaCm", "caderaCm", "abdomenCm", "cuelloCm", "bustoEspaldaCm",
              "anguloFase", "aguaIntracelular", "aguaExtracelular",
              "brazoDerKg", "brazoDerPct", "brazoIzqKg", "brazoIzqPct",
              "troncoKg", "troncoPct", "piernaDerKg", "piernaDerPct", "piernaIzqKg", "piernaIzqPct"
            ];

            for (const key of Object.keys(evolucion.create)) {
              if (floatFields.includes(key)) {
                cleanEvolucion[key] = parseFloatSafe(evolucion.create[key]);
              } else {
                cleanEvolucion[key] = evolucion.create[key];
              }
            }

            // 🌟 INYECCIÓN BLINDADA DE MASA GRASA (Usando parseFloatSafe)
            const payload = evolucion.create || {};
            cleanEvolucion.brazoDerGrasaKg = parseFloatSafe(payload.brazoDerGrasaKg);
            cleanEvolucion.brazoDerGrasaPct = parseFloatSafe(payload.brazoDerGrasaPct);
            cleanEvolucion.brazoIzqGrasaKg = parseFloatSafe(payload.brazoIzqGrasaKg);
            cleanEvolucion.brazoIzqGrasaPct = parseFloatSafe(payload.brazoIzqGrasaPct);
            cleanEvolucion.troncoGrasaKg = parseFloatSafe(payload.troncoGrasaKg);
            cleanEvolucion.troncoGrasaPct = parseFloatSafe(payload.troncoGrasaPct);
            cleanEvolucion.piernaDerGrasaKg = parseFloatSafe(payload.piernaDerGrasaKg);
            cleanEvolucion.piernaDerGrasaPct = parseFloatSafe(payload.piernaDerGrasaPct);
            cleanEvolucion.piernaIzqGrasaKg = parseFloatSafe(payload.piernaIzqGrasaKg);
            cleanEvolucion.piernaIzqGrasaPct = parseFloatSafe(payload.piernaIzqGrasaPct);

            await tx.evolucionClinica.create({
              data: {
                ...cleanEvolucion,
                cita: { connect: { id: nuevaCita.id } },
                paciente: { connect: { id: nuevoPaciente.id } },
              },
            });
          }
        }
        return nuevoPaciente;
      },
      { maxWait: 10000, timeout: 20000 }
    );

    revalidatePath("/", "layout");
    return { success: true, data: resultado };
  } catch (error) {
    return { success: false, error: "Error interno del servidor al procesar la solicitud." };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// ESCRITURA: Actualizar paciente
// ─────────────────────────────────────────────────────────────────────────────
export async function actualizarPaciente(id: string, data: unknown) {
  try {
    const userId = await getAuthenticatedUserId();
    const parseResult = PacientePayloadSchema.safeParse(data);

    if (!parseResult.success) {
      return { success: false, error: 'Datos del paciente inválidos.' };
    }

    const validatedData = parseResult.data as any;
    let anamnesisPayload: any = null;

    if (validatedData.anamnesis) {
      anamnesisPayload = validatedData.anamnesis.update
        ? validatedData.anamnesis.update
        : validatedData.anamnesis.create
          ? validatedData.anamnesis.create
          : validatedData.anamnesis;

      if (anamnesisPayload.alimentosRechazados !== undefined || anamnesisPayload.alimentosAvers !== undefined) {
        anamnesisPayload.aversiones = anamnesisPayload.alimentosAvers || anamnesisPayload.alimentosRechazados;
      }
      delete anamnesisPayload.comidasTrampa;
      delete anamnesisPayload.alimentosRechazados;
      delete anamnesisPayload.alimentosAvers;

      if (Array.isArray(anamnesisPayload.alimentosTrampa)) {
        anamnesisPayload.alimentosTrampa = anamnesisPayload.alimentosTrampa.join(", ");
      }
      if (typeof anamnesisPayload.aversiones === "string") anamnesisPayload.aversiones = [anamnesisPayload.aversiones];
      if (typeof anamnesisPayload.alimentosFav === "string") anamnesisPayload.alimentosFav = [anamnesisPayload.alimentosFav];
      if (typeof anamnesisPayload.actividadesEspecificas === "string") anamnesisPayload.actividadesEspecificas = [anamnesisPayload.actividadesEspecificas];
    }

    const revisado = await prisma.$transaction(
      async (tx) => {
        const { anamnesis, citas, evolucion, estado: _estadoIgnorado, ...datosBase } = validatedData;
        datosBase.nutricionistaId = userId;

        if (datosBase.tallaCm !== undefined && datosBase.tallaCm !== null) {
          datosBase.tallaCm = parseFloatSafe(datosBase.tallaCm);
        }
        if (datosBase.peso !== undefined && datosBase.peso !== null) {
          datosBase.peso = parseFloatSafe(datosBase.peso);
        }

        await tx.paciente.update({
          where: { id, nutricionistaId: userId },
          data: datosBase,
        });

        if (anamnesis) {
          const cleanAnamnesisData: any = {
            objetivo: anamnesisPayload?.objetivo ?? null,
            nivelActividad: anamnesisPayload?.nivelActividad ?? "Ligero",
            descansoSueno: anamnesisPayload?.descansoSueno ?? null,
            hidratacionDiaria: anamnesisPayload?.hidratacionDiaria ?? null,
            consumoAlcohol: anamnesisPayload?.consumoAlcohol ?? null,
            consumoTabaco: anamnesisPayload?.consumoTabaco ?? null,
            estadoHormonal: anamnesisPayload?.estadoHormonal ?? null,
            ritmoDigestivo: anamnesisPayload?.ritmoDigestivo ?? null,
            patronAnsiedad: anamnesisPayload?.patronAnsiedad ?? null,
            nivelEstres: anamnesisPayload?.nivelEstres ?? null,
            frecuenciaComidas: anamnesisPayload?.frecuenciaComidas ?? null,
            condiciones: anamnesisPayload?.condiciones ?? [],
            farmacos: anamnesisPayload?.farmacos ?? anamnesisPayload?.medicamentos ?? null,
            suplementos: anamnesisPayload?.suplementos ?? null,
            alergias: anamnesisPayload?.alergias ?? [],
            sintomasGastro: anamnesisPayload?.sintomasGastro ?? [],
            actividadesEspecificas: anamnesisPayload?.actividadesEspecificas ?? [],
            aversiones: anamnesisPayload?.aversiones ?? [],
            alimentosFav: anamnesisPayload?.alimentosFav ?? [],
            alimentosTrampa: Array.isArray(anamnesisPayload?.alimentosTrampa)
              ? anamnesisPayload.alimentosTrampa.join(", ")
              : anamnesisPayload?.alimentosTrampa ?? null,
            tipoPaciente: anamnesisPayload?.tipoPaciente ?? null,
            tipoCirugia: anamnesisPayload?.tipoCirugia ?? null,
            fechaCirugia: anamnesisPayload?.fechaCirugia ?? null,
            semanasGestacion: anamnesisPayload?.semanasGestacion ?? null,
            usoAnticonceptivos: anamnesisPayload?.uso_anticonceptivos ?? anamnesisPayload?.usoAnticonceptivos ?? null,
            entornoEntrenamiento: anamnesisPayload?.entornoEntrenamiento ?? null,
            horaAyunas: anamnesisPayload?.horaAyunas ?? null,
            horaDesayuno: anamnesisPayload?.horaDesayuno ?? null,
            horaMediaManana: anamnesisPayload?.horaMediaManana ?? null,
            horaAlmuerzo: anamnesisPayload?.horaAlmuerzo ?? null,
            horaMediaTarde: anamnesisPayload?.horaMediaTarde ?? null,
            horaCena: anamnesisPayload?.horaCena ?? null,
            textoAyunas: anamnesisPayload?.textoAyunas ?? null,
            textoDesayuno: anamnesisPayload?.textoDesayuno ?? null,
            textoMediaManana: anamnesisPayload?.textoMediaManana ?? null,
            textoAlmuerzo: anamnesisPayload?.textoAlmuerzo ?? null,
            textoMediaTarde: anamnesisPayload?.textoMediaTarde ?? null,
            textoCena: anamnesisPayload?.textoCena ?? null,
            observaciones: anamnesisPayload?.observaciones ?? null,
          };

          Object.keys(cleanAnamnesisData).forEach((key) => {
            if (cleanAnamnesisData[key] === undefined) {
              delete cleanAnamnesisData[key];
            }
          });

          await tx.anamnesis.upsert({
            where: { pacienteId: id },
            create: { ...cleanAnamnesisData, pacienteId: id },
            update: { ...cleanAnamnesisData },
          });
        }

        if (evolucion && citas?.update?.where?.id) {
          const citaId = citas.update.where.id;
          if (citas?.update?.data) {
            const citaDataToUpdate: any = {};
            if (citas.update.data.fechaHora) citaDataToUpdate.fechaHora = citas.update.data.fechaHora;
            if (citas.update.data.sede) citaDataToUpdate.sede = citas.update.data.sede;
            if (Object.keys(citaDataToUpdate).length > 0) {
              await tx.cita.update({
                where: { id: citaId },
                data: citaDataToUpdate
              });
            }
          }

          const cleanEvolucion: any = {};
          const floatFields = [
            "pesoKg", "porcentajeGrasa", "masaMuscularKg", "grasaVisceral",
            "porcentajeAgua", "edadMetabolica", "tmbCalculada", "getCalculado",
            "cinturaCm", "caderaCm", "abdomenCm", "cuelloCm", "bustoEspaldaCm",
            "anguloFase", "aguaIntracelular", "aguaExtracelular",
            "brazoDerKg", "brazoDerPct", "brazoIzqKg", "brazoIzqPct",
            "troncoKg", "troncoPct", "piernaDerKg", "piernaDerPct", "piernaIzqKg", "piernaIzqPct"
          ];

          for (const key of Object.keys(evolucion)) {
            if (floatFields.includes(key)) {
              cleanEvolucion[key] = parseFloatSafe(evolucion[key]);
            } else {
              cleanEvolucion[key] = evolucion[key];
            }
          }

          // 🌟 INYECCIÓN BLINDADA DE MASA GRASA (Usando parseFloatSafe)
          const payload = evolucion || {};
          cleanEvolucion.brazoDerGrasaKg = parseFloatSafe(payload.brazoDerGrasaKg);
          cleanEvolucion.brazoDerGrasaPct = parseFloatSafe(payload.brazoDerGrasaPct);
          cleanEvolucion.brazoIzqGrasaKg = parseFloatSafe(payload.brazoIzqGrasaKg);
          cleanEvolucion.brazoIzqGrasaPct = parseFloatSafe(payload.brazoIzqGrasaPct);
          cleanEvolucion.troncoGrasaKg = parseFloatSafe(payload.troncoGrasaKg);
          cleanEvolucion.troncoGrasaPct = parseFloatSafe(payload.troncoGrasaPct);
          cleanEvolucion.piernaDerGrasaKg = parseFloatSafe(payload.piernaDerGrasaKg);
          cleanEvolucion.piernaDerGrasaPct = parseFloatSafe(payload.piernaDerGrasaPct);
          cleanEvolucion.piernaIzqGrasaKg = parseFloatSafe(payload.piernaIzqGrasaKg);
          cleanEvolucion.piernaIzqGrasaPct = parseFloatSafe(payload.piernaIzqGrasaPct);

          await tx.evolucionClinica.upsert({
            where: { citaId },
            create: {
              ...cleanEvolucion,
              pacienteId: id,
              citaId,
            },
            update: {
              ...cleanEvolucion,
            },
          });
        }

        const pacienteRevisado = await tx.paciente.findUnique({
          where: { id },
          include: {
            anamnesis: true,
            evoluciones: {
              orderBy: { fechaControl: "desc" }
            },
            citas: {
              include: { evolucion: true },
              orderBy: { fechaHora: "desc" },
            },
            nutricionista: true,
          },
        });

        return pacienteRevisado;
      },
      { maxWait: 10000, timeout: 20000 }
    );

    revalidatePath("/", "layout");
    return { success: true, data: revisado };
  } catch (error: any) {
    console.error("🚨 ERROR PRISMA (UPDATE):", {
      message: error?.message,
      code: error?.code,
      meta: error?.meta,
      stack: error?.stack,
    });
    return { success: false, error: "Revisa los datos numéricos o campos obligatorios." };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// ELIMINACIÓN LÓGICA (Soft Delete): Paciente
// ─────────────────────────────────────────────────────────────────────────────
export async function eliminarPacienteBD(id: string) {
  try {
    const userId = await getAuthenticatedUserId();
    const usuarioDb = await prisma.usuario.findUnique({
      where: { id: userId },
      select: { rol: true },
    });

    const esAdmin = usuarioDb?.rol === "ADMIN";
    const paciente = await prisma.paciente.findFirst({
      where: {
        id,
        ...(esAdmin ? {} : { nutricionistaId: userId }),
      },
      select: { id: true },
    });

    if (!paciente) {
      return { success: false, error: "Paciente no encontrado o acceso denegado." };
    }

    await prisma.$executeRaw`
      UPDATE "Paciente"
      SET "estado" = 'INACTIVO', "updatedAt" = NOW()
      WHERE "id" = ${id}
    `;

    revalidatePath("/", "layout");
    return { success: true };

  } catch (error: any) {
    console.error("[eliminarPacienteBD] Error interno:", error);
    return { success: false, error: "Error interno del servidor." };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// ASIGNACIÓN: Reasignar nutricionista a un paciente
// ─────────────────────────────────────────────────────────────────────────────
export async function actualizarNutricionistaBD(
  pacienteId: string,
  _nombreNutricionista: string,
  emailNutricionista: string
) {
  try {
    const userId = await getAuthenticatedUserId();
    const usuarioSolicitante = await prisma.usuario.findUnique({
      where: { id: userId },
      select: { rol: true },
    });

    if (!usuarioSolicitante || usuarioSolicitante.rol !== 'ADMIN') {
      return { success: false, error: "Acción no permitida. Se requiere rol ADMIN." };
    }

    const nutricionistaDest = await prisma.usuario.findUnique({
      where: { email: emailNutricionista },
      select: { id: true, rol: true },
    });

    if (!nutricionistaDest) {
      return { success: false, error: `No se encontró ninguna nutricionista con ese email.` };
    }

    const pacienteActualizado = await prisma.paciente.update({
      where: { id: pacienteId },
      data: {
        nutricionistaId: nutricionistaDest.id,
      },
    });

    return { success: true, data: pacienteActualizado };
  } catch (error) {
    return { success: false, error: "Error interno del servidor." };
  }
}
