"use client";

import React from "react";
import Link from "next/link";
import { Users, FileText, ChevronRight, MapPin, Search } from "lucide-react";

// Tipado estricto derivado del Fetch del Server Component
export interface PatientRecord {
  id: string;
  dni: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  created_at: string;
  clinics: {
    name: string;
  } | null;
}

interface PatientTableProps {
  patients: PatientRecord[];
}

export default function PatientTable({ patients }: PatientTableProps) {
  // Manejo de Estados Vacíos Elegante (Empty State)
  if (!patients || patients.length === 0) {
    return (
      <div className="w-full flex flex-col items-center justify-center p-12 bg-white rounded-3xl border border-slate-100 shadow-sm min-h-[400px]">
        <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center mb-6">
          <Users className="w-10 h-10 text-emerald-500" />
        </div>
        <h3 className="text-xl font-black text-slate-800 mb-2">No hay pacientes registrados</h3>
        <p className="text-slate-500 text-center max-w-md text-sm mb-8 font-medium">
          El CRM está vacío. Comienza a registrar los historiales antropométricos para empezar a gestionar la clínica.
        </p>
        <button className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/20 transition-all uppercase tracking-wider text-xs">
          + Registrar Primer Paciente
        </button>
      </div>
    );
  }

  // Render de Tabla Principal Clínica
  return (
    <div className="w-full bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden font-sans">
      {/* Header Funcional de la Tabla */}
      <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-slate-800 tracking-tight">Directorio Clínico</h2>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">
            {patients.length} Pacientes Activos
          </p>
        </div>
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="Buscar por DNI o Apellidos..." 
            className="w-full sm:w-64 pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
          />
        </div>
      </div>

      {/* Contenedor Responsivo de Tabla */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/50 border-b border-slate-100">
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500">Documento / ID</th>
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500">Paciente</th>
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500">Contacto</th>
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500">Sede Radicada</th>
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500 text-right">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {patients.map((patient) => (
              <tr key={patient.id} className="hover:bg-slate-50/80 transition-colors group">
                {/* DNI */}
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-700 font-mono bg-slate-100 px-2 py-1 rounded-md">
                      {patient.dni}
                    </span>
                  </div>
                </td>
                
                {/* Nombres y Fecha */}
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex flex-col">
                    <span className="text-sm font-black text-slate-800">
                      {patient.last_name}, {patient.first_name}
                    </span>
                    <span className="text-[10px] uppercase font-bold text-slate-400 mt-1 flex items-center gap-1">
                      Registrado: {new Date(patient.created_at).toLocaleDateString('es-PE')}
                    </span>
                  </div>
                </td>

                {/* Contacto */}
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="text-sm font-medium text-slate-600">
                    {patient.phone || <span className="text-slate-300 italic">No registrado</span>}
                  </span>
                </td>

                {/* Sede Relacional */}
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                    <span className="text-sm font-bold">
                      {patient.clinics?.name || 'Sede Desconocida'}
                    </span>
                  </div>
                </td>

                {/* Actions (Ver Expediente) */}
                <td className="px-6 py-4 whitespace-nowrap text-right">
                  <Link 
                    href={`/paciente/${patient.id}`}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-600 font-bold rounded-lg hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 transition-all text-xs tracking-wide"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Ver Expediente
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
