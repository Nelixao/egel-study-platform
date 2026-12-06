'use client';

import { useEffect } from 'react';

type Props = {
  abierto: boolean;
  titulo: string;
  mensaje: string;
  detalle?: string;
  textoBoton?: string;
  onClose: () => void;
};

export default function LogroModal({
  abierto,
  titulo,
  mensaje,
  detalle,
  textoBoton = '¡Continuar!',
  onClose,
}: Props) {
  useEffect(() => {
    if (!abierto) return;

    function manejarTecla(evento: KeyboardEvent) {
      if (evento.key === 'Escape') onClose();
    }

    window.addEventListener('keydown', manejarTecla);
    return () => window.removeEventListener('keydown', manejarTecla);
  }, [abierto, onClose]);

  if (!abierto) return null;

  return (
    <div
      className="achievement-backdrop fixed inset-0 z-[100] flex items-center justify-center bg-overlay p-5 backdrop-blur-sm"
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="logro-modal-title"
        aria-describedby="logro-modal-message"
        className="achievement-modal-enter relative w-full max-w-md overflow-hidden rounded-card border border-line bg-surface p-7 text-center sm:p-9"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar celebración"
          className="absolute right-4 top-4 z-10 rounded-full p-2 text-ink-subtle transition-colors hover:bg-surface-muted hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          <svg
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="m6 6 12 12M18 6 6 18"
            />
          </svg>
        </button>

        <div className="relative mx-auto mb-5 grid h-20 w-20 place-items-center rounded-full bg-warning-soft text-warning">
          <svg
            className="achievement-icon h-11 w-11"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.7}
              d="m12 3 2.7 5.47 6.03.88-4.36 4.25 1.03 6.01L12 16.77l-5.4 2.84 1.03-6.01L3.27 9.35l6.03-.88L12 3Z"
            />
          </svg>
        </div>

        <div className="relative">
          <p className="eyebrow text-warning">
            Logro desbloqueado
          </p>
          <h2
            id="logro-modal-title"
            className="mt-3 text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
          >
            {titulo}
          </h2>
          <p
            id="logro-modal-message"
            className="mt-3 text-sm leading-relaxed text-ink-muted"
          >
            {mensaje}
          </p>
          {detalle && (
            <p className="mt-4 rounded-card bg-surface-muted px-4 py-3 text-sm font-medium text-ink">
              {detalle}
            </p>
          )}
          <button
            type="button"
            onClick={onClose}
            className="btn btn-primary mt-7 min-h-12 w-full"
          >
            {textoBoton}
          </button>
        </div>
      </section>
    </div>
  );
}
