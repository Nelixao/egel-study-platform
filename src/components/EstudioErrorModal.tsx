'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { agregarNotaError } from '@/app/actions/lecciones';

export type EstudioErrorPregunta = {
  enunciado: string;
  opcionA: string;
  opcionB: string;
  opcionC: string;
  respuestaCorrecta: string;
  explicacion: string | null;
};

export type EstudioErrorLeccion = {
  id: number;
  titulo: string;
  slug: string;
} | null;

export default function EstudioErrorModal({
  isOpen,
  onClose,
  pregunta,
  leccion,
}: {
  isOpen: boolean;
  onClose: () => void;
  pregunta: EstudioErrorPregunta;
  leccion: EstudioErrorLeccion;
}) {
  const router = useRouter();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [nota, setNota] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [guardando, startTransition] = useTransition();
  const respuestaCorrecta =
    pregunta.respuestaCorrecta === 'A'
      ? pregunta.opcionA
      : pregunta.respuestaCorrecta === 'B'
        ? pregunta.opcionB
        : pregunta.opcionC;

  useEffect(() => {
    if (!isOpen) return;

    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    textareaRef.current?.focus();

    function cerrarConEscape(event: KeyboardEvent) {
      if (event.key === 'Escape' && !guardando) onClose();
    }

    window.addEventListener('keydown', cerrarConEscape);
    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener('keydown', cerrarConEscape);
    };
  }, [guardando, isOpen, onClose]);

  if (!isOpen) return null;

  function guardarYEstudiar() {
    if (!leccion || !nota.trim() || guardando) return;
    setError(null);

    startTransition(async () => {
      try {
        const resultado = await agregarNotaError(leccion.id, nota);
        if ('error' in resultado) {
          setError(resultado.error);
          return;
        }

        onClose();
        router.push(`/subarea/${encodeURIComponent(leccion.slug)}/${leccion.id}`);
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : 'No se pudo guardar la nota. Inténtalo de nuevo.'
        );
      }
    });
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-overlay p-4 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !guardando) onClose();
      }}
    >
      <section
        aria-labelledby="estudio-error-titulo"
        aria-modal="true"
        className="my-auto max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-card border border-line bg-surface p-5 text-ink sm:p-7"
        role="dialog"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow text-accent-ink">
              Active recall · Aprender del error
            </p>
            <h2
              id="estudio-error-titulo"
              className="mt-2 text-xl font-semibold tracking-tight text-ink sm:text-2xl"
            >
              Estudio activo por error
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={guardando}
            aria-label="Cerrar"
            className="btn btn-ghost min-h-11 min-w-11 p-0"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                d="m6 6 12 12M18 6 6 18"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="space-y-4">
          <div className="rounded-card border border-line bg-surface-muted p-4 sm:p-5">
            <p className="eyebrow">
              Pregunta
            </p>
            <p className="mt-2 text-base font-medium leading-relaxed text-ink">
              {pregunta.enunciado}
            </p>
          </div>

          <div className="rounded-card border border-success/30 bg-success-soft p-4 sm:p-5">
            <p className="eyebrow text-success">
              <span aria-hidden="true">✓ </span>Respuesta correcta · {pregunta.respuestaCorrecta}
            </p>
            <p className="mt-2 leading-relaxed text-ink">
              {respuestaCorrecta}
            </p>
          </div>

          <div className="rounded-card border border-line p-4 sm:p-5">
            <p className="eyebrow">
              Explicación
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink">
              {pregunta.explicacion || 'Esta pregunta aún no tiene explicación.'}
            </p>
          </div>

          {!leccion && (
            <p
              className="rounded-card border border-warning/30 bg-warning-soft px-4 py-3 text-sm leading-relaxed text-ink"
              role="status"
            >
              Esta pregunta no tiene una lección vinculada. Puedes crear una
              desde el panel de Admin
            </p>
          )}

          <div className="space-y-2">
            <label
              htmlFor="nota-estudio-error"
              className="block text-sm font-semibold text-ink"
            >
              Tu reflexión
            </label>
            <textarea
              ref={textareaRef}
              id="nota-estudio-error"
              value={nota}
              onChange={(event) => setNota(event.target.value)}
              maxLength={10000}
              placeholder="Escribe con tus palabras qué aprendiste de este error..."
              className="min-h-36 w-full resize-y rounded-card border border-line bg-surface px-4 py-3 text-base leading-relaxed text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
            />
            {leccion && (
              <p className="text-xs text-ink-subtle">
                Se añadirá al final de «{leccion.titulo}».
              </p>
            )}
          </div>

          {error && (
            <p
              className="rounded-card border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger"
              role="alert"
            >
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={guardando}
              className="btn btn-secondary min-h-12 px-5"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={guardarYEstudiar}
              disabled={!leccion || !nota.trim() || guardando}
              className="btn btn-primary min-h-12 px-5"
            >
              {guardando ? 'Guardando…' : 'Guardar y Estudiar'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
