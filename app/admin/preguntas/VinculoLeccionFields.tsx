'use client';

import { useState } from 'react';

type Subarea = {
  id: number;
  nombre: string;
  areaNombre: string | null;
};

type Leccion = {
  id: number;
  subareaId: number | null;
  titulo: string;
};

export default function VinculoLeccionFields({
  subareas,
  lecciones,
  subareaInicial = null,
  leccionInicial = null,
  dark = false,
}: {
  subareas: Subarea[];
  lecciones: Leccion[];
  subareaInicial?: number | null;
  leccionInicial?: number | null;
  dark?: boolean;
}) {
  const [subareaId, setSubareaId] = useState<number | null>(subareaInicial);
  const [leccionId, setLeccionId] = useState<number | null>(leccionInicial);
  const fieldClass = dark
    ? 'w-full rounded-xl border border-slate-600/70 bg-slate-900/80 px-4 py-3 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-400/50'
    : 'w-full bg-[#F2F2F7] border-0 rounded-xl px-4 py-3 text-sm text-black focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40';
  const labelClass = dark
    ? 'block text-sm font-medium text-slate-200'
    : 'block text-sm font-medium text-black';
  const leccionesDisponibles = lecciones.filter(
    (leccion) => leccion.subareaId === subareaId
  );

  return (
    <>
      <div className="space-y-2 px-5 py-4">
        <label htmlFor="subareaId" className={labelClass}>
          Subárea
        </label>
        <select
          id="subareaId"
          name="subareaId"
          required
          value={subareaId ?? ''}
          onChange={(event) => {
            setSubareaId(event.target.value ? Number(event.target.value) : null);
            setLeccionId(null);
          }}
          className={fieldClass}
        >
          <option value="">Selecciona una subárea</option>
          {subareas.map((subarea) => (
            <option key={subarea.id} value={subarea.id}>
              {subarea.areaNombre ? `${subarea.areaNombre} → ` : ''}
              {subarea.nombre}
            </option>
          ))}
        </select>
      </div>

      {subareaId !== null && (
        <div className="space-y-2 px-5 py-4">
          <label htmlFor="leccionId" className={labelClass}>
            Vincular a lección (opcional)
          </label>
          <select
            id="leccionId"
            name="leccionId"
            value={leccionId ?? ''}
            onChange={(event) =>
              setLeccionId(event.target.value ? Number(event.target.value) : null)
            }
            className={fieldClass}
          >
            <option value="">Sin lección vinculada</option>
            {leccionesDisponibles.map((leccion) => (
              <option key={leccion.id} value={leccion.id}>
                {leccion.titulo}
              </option>
            ))}
          </select>
          {leccionesDisponibles.length === 0 && (
            <p className={dark ? 'text-xs text-slate-400' : 'text-xs text-[#8E8E93]'}>
              Esta subárea aún no tiene lecciones.
            </p>
          )}
        </div>
      )}
    </>
  );
}
