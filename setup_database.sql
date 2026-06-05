-- INSTRUCCIÓN PARA EL ADMINISTRADOR DE BASE DE DATOS: 
-- Copia íntegramente todo este código y pégalo en el "SQL Editor" de tu panel de Supabase.
-- Dale clic en "Run" (Ejecutar) para crear la tabla de pacientes y popularla con los datos iniciales necesarios para el MVP.

-- 1. Creamos la tabla 'pacientes' que reemplazará a 'pacientes_mock'
CREATE TABLE IF NOT EXISTS public.pacientes (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    nombre TEXT NOT NULL,
    edad TEXT NOT NULL,
    ultima_cita TEXT NOT NULL,
    nutricionista_asignado TEXT NOT NULL,
    estado TEXT DEFAULT 'Activo' NOT NULL,
    datos_clinicos JSONB DEFAULT '{}'::jsonb
);

-- Habilitamos temporalmente las políticas de seguridad para acceso anónimo si aplica en el futuro.
ALTER TABLE public.pacientes ENABLE ROW LEVEL SECURITY;
-- Para este ejercicio de desarrollo MVP, crearemos una política de acceso libre de lectura para usuarios anónimos (Frontend).
CREATE POLICY "Permitir lectura a todo el mundo" ON public.pacientes FOR SELECT USING (true);

-- 2. Insertamos la data mockeada que el sistema usaba previamente. 
-- Mantenemos las relaciones de texto de los nutricionistas para que funcione con el RBAC actual:
INSERT INTO public.pacientes (id, nombre, edad, ultima_cita, nutricionista_asignado, estado)
VALUES 
    ('pac-001', 'Carlos Mendoza', '34', '2023-11-05', 'Dra. Ana Silva', 'Activo'),
    ('pac-002', 'Lucía Fernández', '28', '2023-11-06', 'Dra. Ana Silva', 'Inactivo'),
    ('pac-003', 'Roberto Quispe', '45', '2023-11-02', 'Dr. Luis Gómez', 'Activo');
