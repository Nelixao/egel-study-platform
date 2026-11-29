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
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !guardando) onClose();
      }}
    >
      <section
        aria-labelledby="estudio-error-titulo"
        aria-modal="true"
        className="my-auto max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-[24px] border border-white/10 bg-gradient-to-br from-slate-800/95 to-slate-900/95 p-5 text-slate-200 shadow-[0_24px_80px_-24px_rgba(0,0,0,0.8)] backdrop-blur-2xl sm:p-7"
        role="dialog"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-300">
              Active recall · Aprender del error
            </p>
            <h2
              id="estudio-error-titulo"
              className="mt-2 text-xl font-bold tracking-tight text-slate-100 sm:text-2xl"
            >
              Estudio activo por error
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={guardando}
            aria-label="Cerrar"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition-colors hover:bg-white/10 disabled:opacity-50"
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
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 sm:p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Pregunta
            </p>
            <p className="mt-2 text-base font-medium leading-relaxed text-slate-100">
              {pregunta.enunciado}
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-300/25 bg-emerald-300/[0.08] p-4 sm:p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-300">
              Respuesta correcta · {pregunta.respuestaCorrecta}
            </p>
            <p className="mt-2 leading-relaxed text-emerald-100">
              {respuestaCorrecta}
            </p>
          </div>

          <div className="rounded-2xl border border-violet-300/15 bg-violet-300/[0.05] p-4 sm:p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-violet-200">
              Explicación
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-loose text-slate-200">
              {pregunta.explicacion || 'Esta pregunta aún no tiene explicación.'}
            </p>
          </div>

          {!leccion && (
            <p
              className="rounded-xl border border-amber-300/20 bg-amber-300/[0.07] px-4 py-3 text-sm leading-relaxed text-amber-100"
              role="status"
            >
              Esta pregunta no tiene una lección vinculada. Puedes crear una
              desde el panel de Admin
            </p>
          )}

          <div className="space-y-2">
            <label
              htmlFor="nota-estudio-error"
              className="block text-sm font-semibold text-slate-100"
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
              className="min-h-36 w-full resize-y rounded-2xl border border-slate-600/70 bg-slate-950/50 px-4 py-3 text-base leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-violet-300/60 focus:outline-none focus:ring-2 focus:ring-violet-300/20"
            />
            {leccion && (
              <p className="text-xs text-slate-400">
                Se añadirá al final de «{leccion.titulo}».
              </p>
            )}
          </div>

          {error && (
            <p
              className="rounded-xl border border-rose-300/20 bg-rose-300/[0.08] px-4 py-3 text-sm text-rose-200"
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
              className="min-h-12 rounded-xl border border-white/10 bg-white/5 px-5 text-sm font-semibold text-slate-200 transition-colors hover:bg-white/10 disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={guardarYEstudiar}
              disabled={!leccion || !nota.trim() || guardando}
              className="min-h-12 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 px-5 text-sm font-semibold text-white shadow-lg shadow-violet-950/30 transition-[transform,filter] duration-150 hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:brightness-100"
            >
              {guardando ? 'Guardando…' : 'Guardar y Estudiar'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
