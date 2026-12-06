'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import Flashcards from '../../banco/[slug]/Flashcards';
import { obtenerIdsPendientesHoy } from '@/lib/repaso-espaciado';

type PreguntaSR = {
  id: number;
  enunciado: string;
  opcionA: string;
  opcionB: string;
  opcionC: string;
  respuestaCorrecta: string;
  explicacion: string | null;
  pista: string | null;
  dificultad: string | null;
  leccionId: number | null;
  leccionTitulo: string | null;
  subareaSlug: string;
  subareaNombre: string;
};

export default function SRSession({
  preguntas,
}: {
  preguntas: PreguntaSR[];
}) {
  const [idsPendientes, setIdsPendientes] = useState<number[]>([]);
  const [visitadas, setVisitadas] = useState<Set<number>>(() => new Set());
  const [cargado, setCargado] = useState(false);

  const preguntasPorId = useMemo(
    () => new Map(preguntas.map((p) => [p.id, p])),
    [preguntas]
  );

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const disponibles = new Set(preguntas.map((p) => p.id));
      setIdsPendientes(
        obtenerIdsPendientesHoy().filter((id) => disponibles.has(id))
      );
      setCargado(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [preguntas]);

  const pendientes = idsPendientes
    .map((id) => preguntasPorId.get(id))
    .filter((p): p is PreguntaSR => p !== undefined);

  const actual = pendientes.find((p) => !visitadas.has(p.id));
  const total = idsPendientes.length;
  const completadas = visitadas.size;

  function avanzar(preguntaId: number) {
    setVisitadas((prev) => {
      const siguiente = new Set(prev);
      siguiente.add(preguntaId);
      return siguiente;
    });
  }

  return (
    <main className="min-h-screen bg-canvas">
      <header>
        <div className="mx-auto max-w-3xl px-5 pb-2 pt-10 sm:pt-14">
          <Link
            href="/hoy"
            className="mb-4 inline-block text-sm font-medium text-accent-ink hover:text-accent-hover"
          >
            ← Volver a Hoy
          </Link>
          <p className="eyebrow">
            Repaso espaciado
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink md:text-4xl">
            Tarjetas de hoy
          </h1>
          {cargado && (
            <p className="mt-2 text-sm text-ink-muted">
              {completadas} de {total}{' '}
              {total === 1 ? 'tarjeta completada' : 'tarjetas completadas'}
            </p>
          )}
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-5 py-8">
        {!cargado ? (
          <div className="card p-8 text-center text-sm text-ink-muted">
            Cargando tarjetas de repaso…
          </div>
        ) : total === 0 ? (
          <div className="card p-8 text-center">
            <p className="text-4xl mb-3" aria-hidden="true">
              🎉
            </p>
            <h2 className="text-xl font-semibold text-ink">
              No tienes tarjetas pendientes hoy
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              Las tarjetas aparecen aquí según los intervalos de repaso. ¡Sigue
              practicando para generar más!
            </p>
            <Link
              href="/simulador"
              className="btn btn-primary mt-5"
            >
              Ir al simulador
            </Link>
          </div>
        ) : actual ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between px-1 mb-2">
              <p className="eyebrow">
                {actual.subareaNombre}
              </p>
              <p className="text-xs tabular-nums text-ink-subtle">
                {completadas + 1} / {total}
              </p>
            </div>
            <Flashcards
              key={actual.id}
              preguntas={[actual]}
              onRespuesta={(preguntaId) => avanzar(preguntaId)}
              onComplete={() => avanzar(actual.id)}
              onCompleteLabel={
                pendientes.filter((p) => !visitadas.has(p.id) && p.id !== actual.id).length > 0
                  ? 'Siguiente tarjeta →'
                  : 'Terminar sesión'
              }
            />
          </div>
        ) : (
          <div className="card p-8 text-center">
            <p className="text-4xl mb-3" aria-hidden="true">
              ✅
            </p>
            <h2 className="text-xl font-semibold text-ink">
              ¡Sesión completada!
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              Repasaste {completadas}{' '}
              {completadas === 1 ? 'tarjeta' : 'tarjetas'} hoy. Los intervalos
              se actualizaron según tus respuestas.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center mt-5">
              <Link
                href="/hoy"
                className="btn btn-primary"
              >
                Volver a Hoy
              </Link>
              <Link
                href="/simulador"
                className="btn btn-secondary"
              >
                Seguir practicando
              </Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
