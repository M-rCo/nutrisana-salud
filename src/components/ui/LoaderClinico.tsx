import React from 'react';

export default function LoaderClinico({ mensaje = "Sincronizando datos clínicos..." }: { mensaje?: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-64 w-full opacity-80 animate-pulse bg-white rounded-2xl border border-slate-100 shadow-sm">
      <div className="w-10 h-10 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mb-4"></div>
      <p className="text-slate-500 font-medium tracking-wide text-sm">{mensaje}</p>
    </div>
  );
}
