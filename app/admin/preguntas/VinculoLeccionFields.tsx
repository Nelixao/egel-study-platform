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
    ? 'w-full rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent/50'
    : 'w-full bg-surface-muted border-0 rounded-xl px-4 py-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent/40';
  const labelClass = dark
    ? 'block text-sm font-medium text-ink'
    : 'block text-sm font-medium text-ink';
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
            <p className={dark ? 'text-xs text-ink-muted' : 'text-xs text-ink-muted'}>
              Esta subárea aún no tiene lecciones.
            </p>
          )}
        </div>
      )}
    </>
  );
}
