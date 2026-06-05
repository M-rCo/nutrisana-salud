"use server";

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { getSessionAction } from "./auth";

const prisma = new PrismaClient();

// ─────────────────────────────────────────────────────────────────────────────
// VALIDACIÓN DE SEGURIDAD
// ─────────────────────────────────────────────────────────────────────────────
async function asegurarAdmin() {
  const session = await getSessionAction();
  if (!session || session.rol !== "ADMIN") {
    throw new Error("Acceso denegado: Se requiere rol de Administrador.");
  }
  return session;
}

// ─────────────────────────────────────────────────────────────────────────────
// CRUD DE USUARIOS (SOLO ADMIN)
// ─────────────────────────────────────────────────────────────────────────────

export async function obtenerEquipoAction() {
  await asegurarAdmin();
  const usuarios = await prisma.usuario.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      nombre: true,
      email: true,
      rol: true,
      isActive: true,
      createdAt: true,
    }
  });
  return { success: true, data: usuarios };
}

export async function crearUsuarioAction(data: { nombre: string; email: string; rol: "ADMIN" | "NUTRICIONISTA"; contrasena: string }) {
  await asegurarAdmin();
  try {
    const existe = await prisma.usuario.findUnique({ where: { email: data.email.toLowerCase() } });
    if (existe) return { success: false, error: "El correo ya está registrado." };

    const hash = await bcrypt.hash(data.contrasena, 10);

    const nuevo = await prisma.usuario.create({
      data: {
        nombre: data.nombre,
        email: data.email.toLowerCase(),
        rol: data.rol,
        contrasena: hash,
      }
    });

    revalidatePath("/dashboard/equipo");
    return { success: true, data: nuevo.id };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function editarUsuarioAction(id: string, data: { nombre: string; email: string; rol: "ADMIN" | "NUTRICIONISTA"; isActive: boolean }) {
  await asegurarAdmin();
  try {
    const existeEmail = await prisma.usuario.findFirst({
      where: { email: data.email.toLowerCase(), id: { not: id } }
    });
    if (existeEmail) return { success: false, error: "El correo ya está en uso por otro usuario." };

    await prisma.usuario.update({
      where: { id },
      data: {
        nombre: data.nombre,
        email: data.email.toLowerCase(),
        rol: data.rol,
        isActive: data.isActive
      }
    });

    revalidatePath("/dashboard/equipo");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function eliminarUsuarioAction(id: string) {
  await asegurarAdmin();
  try {
    // Baja lógica en lugar de borrado físico para no romper referencias (citas, pacientes)
    await prisma.usuario.update({
      where: { id },
      data: { isActive: false }
    });

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function eliminarFisicoUsuarioAction(id: string) {
  await asegurarAdmin();
  try {
    await prisma.$transaction([
      // 1. Desvincular Citas
      prisma.cita.updateMany({
        where: { nutricionistaId: id },
        data: { nutricionistaId: null as any }
      }),
      // 2. Desvincular Planes Nutricionales
      prisma.planNutricional.updateMany({
        where: { creadorId: id },
        data: { creadorId: null as any }
      }),
      // 3. Desvincular Tokens EFCA
      prisma.efcaToken.updateMany({
        where: { nutricionistaId: id },
        data: { nutricionistaId: null as any }
      }),
      // 4. Desvincular Pacientes (Orphan protection)
      prisma.paciente.updateMany({
        where: { nutricionistaId: id },
        data: { nutricionistaId: null as any }
      }),
      // 5. Finalmente, eliminar físicamente al usuario
      prisma.usuario.delete({
        where: { id }
      })
    ]);

    revalidatePath("/dashboard/equipo");
    revalidatePath("/"); // Lista de pacientes
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function resetearContrasenaAction(id: string, nuevaContrasena: string) {
  await asegurarAdmin();
  try {
    const hash = await bcrypt.hash(nuevaContrasena, 10);
    await prisma.usuario.update({
      where: { id },
      data: { contrasena: hash }
    });

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// CONFIGURACIÓN DE PERFIL (CUALQUIER USUARIO LOGUEADO)
// ─────────────────────────────────────────────────────────────────────────────

export async function cambiarMiContrasenaAction(contrasenaActual: string, nuevaContrasena: string) {
  try {
    const session = await getSessionAction();
    if (!session) return { success: false, error: "No autenticado" };

    const usuarioDb = await prisma.usuario.findUnique({ where: { id: session.id } });
    if (!usuarioDb || !usuarioDb.contrasena) return { success: false, error: "Usuario inválido" };

    const passwordMatch = await bcrypt.compare(contrasenaActual, usuarioDb.contrasena);
    if (!passwordMatch) {
      return { success: false, error: "La contraseña actual es incorrecta." };
    }

    const hash = await bcrypt.hash(nuevaContrasena, 10);
    await prisma.usuario.update({
      where: { id: session.id },
      data: { contrasena: hash }
    });

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
