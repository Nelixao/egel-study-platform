import Link from 'next/link';

/**
 * Bloque de retroalimentación tras responder una pregunta.
 * El resultado se comunica con ícono (✓/✗) y texto, no solo con color.
 */
export function Retroalimentacion({
  correcta,
  respuestaCorrecta,
  explicacion,
  hrefLeccion,
  onVerLeccion,
  onAnotar,
}: {
  correcta: boolean;
  respuestaCorrecta: string;
  explicacion?: string | null;
  hrefLeccion?: string | null;
  /** Si se indica, "Ver lección" abre el panel lateral en lugar de navegar */
  onVerLeccion?: () => void;
  onAnotar?: () => void;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`mt-6 rounded-card border p-5 ${
        correcta
          ? 'answer-feedback-correct border-success/40 bg-success-soft'
          : 'answer-feedback-incorrect border-danger/40 bg-danger-soft'
      }`}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span
          aria-hidden="true"
          className={`grid h-8 w-8 place-items-center rounded-full text-base font-bold text-surface ${
            correcta ? 'bg-success' : 'bg-danger'
          }`}
        >
          {correcta ? '✓' : '✗'}
        </span>
        <span
          className={`text-lg font-semibold ${
            correcta ? 'text-success' : 'text-danger'
          }`}
        >
          {correcta ? '¡Correcto!' : 'Incorrecto'}
        </span>
        {!correcta && (
          <span className="text-sm text-ink">
            La respuesta correcta es{' '}
            <strong className="font-semibold">{respuestaCorrecta}</strong>.
          </span>
        )}
      </div>

      {explicacion && (
        <p className="mt-3 text-sm leading-relaxed text-ink md:text-base">
          {explicacion}
        </p>
      )}

      {(hrefLeccion || onVerLeccion || (!correcta && onAnotar)) && (
        <div className="mt-4 flex flex-wrap gap-2">
          {onVerLeccion ? (
            <button type="button" onClick={onVerLeccion} className="btn btn-secondary">
              <span aria-hidden="true">📖</span>
              Ver lección relacionada
            </button>
          ) : hrefLeccion && (
            <Link href={hrefLeccion} className="btn btn-secondary">
              <span aria-hidden="true">📖</span>
              Ver lección relacionada
            </Link>
          )}
          {!correcta && onAnotar && (
            <button type="button" onClick={onAnotar} className="btn btn-secondary">
              <span aria-hidden="true">✍️</span>
              Anotar en la lección
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** Etiqueta Correcta/Incorrecta con ícono, para no depender solo del color. */
export function EtiquetaResultado({ correcta }: { correcta: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ${
        correcta ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger'
      }`}
    >
      <span aria-hidden="true">{correcta ? '✓' : '✗'}</span>
      {correcta ? 'Correcta' : 'Incorrecta'}
    </span>
  );
}
