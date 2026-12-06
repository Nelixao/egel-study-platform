'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import Flashcards from '../banco/[slug]/Flashcards';
import PantallaResultados from '@/components/resultados/PantallaResultados';
import type { PreguntaResultado } from '@/lib/resultados';
import {
  obtenerIdsErroresPendientes,
  obtenerIntentos,
} from '@/lib/progreso';

type PreguntaRepaso = {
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
  subareaPeso: number | null;
};

export default function RepasarSession({
  preguntas,
}: {
  preguntas: PreguntaRepaso[];
}) {
  const [idsPendientes, setIdsPendientes] = useState<number[]>([]);
  const [visitadas, setVisitadas] = useState<number[]>([]);
  const [preguntaResuelta, setPreguntaResuelta] = useState(false);
  const [cargado, setCargado] = useState(false);
  // Respuestas de esta ronda, en el orden en que se contestaron.
  const [respuestasSesion, setRespuestasSesion] = useState<Record<number, string>>({});
  const [ordenSesion, setOrdenSesion] = useState<number[]>([]);
  const [sesionId, setSesionId] = useState('');
  // Si se eligió "Repasar solo las falladas", limita la ronda a esas preguntas.
  const [soloIds, setSoloIds] = useState<number[] | null>(null);
  const preguntasPorId = useMemo(
    () => new Map(preguntas.map((pregunta) => [pregunta.id, pregunta])),
    [preguntas]
  );
  const preguntasPendientes = idsPendientes
    .filter((id) => soloIds === null || soloIds.includes(id))
    .map((id) => preguntasPorId.get(id))
    .filter((pregunta): pregunta is PreguntaRepaso => pregunta !== undefined);
  const preguntasRespondidas = ordenSesion
    .map((id) => preguntasPorId.get(id))
    .filter((pregunta): pregunta is PreguntaRepaso => pregunta !== undefined);
  const siguientePregunta = preguntasPendientes.find(
    (pregunta) => !visitadas.includes(pregunta.id)
  );

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const disponibles = new Set(preguntas.map((pregunta) => pregunta.id));
      setIdsPendientes(
        obtenerIdsErroresPendientes(obtenerIntentos()).filter((id) =>
          disponibles.has(id)
        )
      );
      setSesionId(`repaso-${Date.now()}`);
      setCargado(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [preguntas]);

  function avanzarPregunta() {
    if (!siguientePregunta) return;

    setVisitadas((actuales) => [...actuales, siguientePregunta.id]);
  }

  function reiniciarSesion(ids: number[] | null = null) {
    setVisitadas([]);
    setPreguntaResuelta(false);
    setRespuestasSesion({});
    setOrdenSesion([]);
    setSoloIds(ids);
    setSesionId(`repaso-${Date.now()}`);
    window.scrollTo({ top: 0 });
  }

  function registrarRespuesta(preguntaId: number, letra: string) {
    setRespuestasSesion((actuales) => ({ ...actuales, [preguntaId]: letra }));
    setOrdenSesion((actuales) =>
      actuales.includes(preguntaId) ? actuales : [...actuales, preguntaId]
    );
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
            Práctica personalizada
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink md:text-4xl">
            Repasar mis errores
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            {preguntasPendientes.length}{' '}
            {preguntasPendientes.length === 1
              ? 'pregunta pendiente'
              : 'preguntas pendientes'}
          </p>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-5 py-8">
        {!cargado ? (
          <div className="card p-8 text-center text-sm text-ink-muted">
            Cargando tus errores guardados…
          </div>
        ) : preguntaResuelta ? (
          <div className="card p-8 text-center">
            <p className="text-4xl mb-3" aria-hidden="true">
              ✅
            </p>
            <h2 className="text-xl font-semibold text-ink">
              ¡Respuesta correcta!
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              La pregunta ya no aparece entre tus errores pendientes.
            </p>
            <button
              type="button"
              onClick={() => setPreguntaResuelta(false)}
              className="btn btn-primary mt-5"
            >
              Continuar repaso
            </button>
          </div>
        ) : siguientePregunta ? (
          <div className="space-y-4">
            <p className="eyebrow px-1">
              {siguientePregunta.subareaNombre}
            </p>
            <Flashcards
              key={siguientePregunta.id}
              preguntas={[siguientePregunta]}
              onRespuesta={(preguntaId, correcta, letra) => {
                registrarRespuesta(preguntaId, letra);
                if (correcta) {
                  setIdsPendientes((actuales) =>
                    actuales.filter((id) => id !== preguntaId)
                  );
                  setPreguntaResuelta(true);
                }
              }}
              onComplete={avanzarPregunta}
              onCompleteLabel={
                preguntasPendientes.length > 1
                  ? 'Siguiente error →'
                  : 'Terminar repaso'
              }
            />
          </div>
        ) : preguntasRespondidas.length > 0 ? (
          <PantallaResultados
            key={sesionId}
            sesionId={sesionId}
            modo="repaso"
            preguntas={preguntasRespondidas satisfies PreguntaResultado[]}
            respuestas={respuestasSesion}
            onRepasarFalladas={(falladas) =>
              reiniciarSesion(falladas.map((pregunta) => pregunta.id))
            }
            onNuevaSesion={() => reiniciarSesion()}
            textoNuevaSesion="Repasar todos mis errores"
          />
        ) : preguntasPendientes.length > 0 ? (
          <div className="card p-8 text-center">
            <p className="text-4xl mb-3" aria-hidden="true">
              ✅
            </p>
            <h2 className="text-xl font-semibold text-ink">
              Terminaste esta ronda
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              Aún quedan {preguntasPendientes.length}{' '}
              {preguntasPendientes.length === 1
                ? 'pregunta por reforzar'
                : 'preguntas por reforzar'}. Si ya contestaste alguna bien, se quitará
              del repaso al continuar.
            </p>
            <button
              type="button"
              onClick={() => reiniciarSesion()}
              className="btn btn-primary mt-5"
            >
              Repasar errores pendientes
            </button>
          </div>
        ) : (
          <div className="card p-8 text-center">
            <p className="text-4xl mb-3" aria-hidden="true">
              🎉
            </p>
            <h2 className="text-xl font-semibold text-ink">
              No tienes errores pendientes
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              Las preguntas desaparecen del repaso cuando tu respuesta más reciente
              es correcta.
            </p>
            <Link
              href="/simulador"
              className="btn btn-primary mt-5"
            >
              Seguir practicando
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
