'use client';

import type { EstadoSeccion } from './IndiceLeccion';

/** Botones "Lo entendí" / "Repasar después" al final de una sección. */
export default function Autoevaluacion({
  nombreSeccion,
  estado,
  onCambiar,
}: {
  nombreSeccion: string;
  estado: EstadoSeccion | undefined;
  onCambiar: (estado: EstadoSeccion | undefined) => void;
}) {
  // Pulsar la opción ya elegida la desmarca.
  const elegir = (opcion: EstadoSeccion) =>
    onCambiar(estado === opcion ? undefined : opcion);

  return (
    <div
      role="group"
      aria-label={`Autoevaluación: ${nombreSeccion}`}
      className="not-prose autoevaluacion mt-8 flex flex-col gap-3 rounded-card border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-sm font-medium text-ink-muted">
        ¿Cómo te fue con esta sección?
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          aria-pressed={estado === 'entendida'}
          onClick={() => elegir('entendida')}
          className="autoevaluacion-opcion"
          data-tipo="entendida"
        >
          <span aria-hidden="true">✓</span> Lo entendí
        </button>
        <button
          type="button"
          aria-pressed={estado === 'repasar'}
          onClick={() => elegir('repasar')}
          className="autoevaluacion-opcion"
          data-tipo="repasar"
        >
          <span aria-hidden="true">✗</span> Repasar después
        </button>
      </div>
    </div>
  );
}
