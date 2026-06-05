"use client";

export default function PrintButton() {
  return (
    <button 
      onClick={() => window.print()} 
      className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium px-4 py-2 rounded-md shadow-sm text-sm transition-colors"
    >
      🖨️ IMPRIMIR PDF
    </button>
  );
}
