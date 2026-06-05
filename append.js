const fs = require('fs');

let c = fs.readFileSync('src/actions/dieta.actions.ts', 'utf8');

c += `\n
export async function guardarPlanNutricionalAction(
  pacienteId: string, 
  dietaSemanal: Record<string, any[]>, 
  objetivoCalorico: number, 
  enfoque: string
) {
  try {
    const userId = await getAuthenticatedUserId();
    
    // Inactivar planes anteriores del paciente (opcional, o simplemente crearlo activo)
    await prisma.planNutricional.updateMany({
      where: { pacienteId, isActive: true },
      data: { isActive: false }
    });

    const nuevoPlan = await prisma.planNutricional.create({
      data: {
        pacienteId,
        creadorId: userId,
        objetivoCalorico,
        enfoque,
        isActive: true,
        dias: {
          create: Object.entries(dietaSemanal).map(([diaNombre, comidas], dIdx) => ({
             nombreDia: diaNombre,
             orden: dIdx + 1,
             comidas: {
               create: (comidas || []).map((comida, cIdx) => ({
                 titulo: comida.titulo,
                 hora: comida.hora,
                 orden: cIdx + 1,
                 kcalTotales: comida.macros.calorias,
                 proteinaGramos: comida.macros.prot,
                 carboGramos: comida.macros.carb,
                 grasaGramos: comida.macros.gras,
                 alimentos: {
                   create: comida.alimentos.map((alim: any) => ({
                     nombre: alim.nombre,
                     cantidad: typeof alim.cantidad === 'string' ? parseFloat(alim.cantidad) : alim.cantidad,
                     unidad: alim.unidad
                   }))
                 }
               }))
             }
          }))
        }
      }
    });

    return { success: true, planId: nuevoPlan.id };
  } catch (error: any) {
    console.error("Error guardando plan:", error);
    return { success: false, error: error.message };
  }
}
`;

fs.writeFileSync('src/actions/dieta.actions.ts', c);
