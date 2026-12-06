'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import {
  calcularEstadisticas,
  calcularLogros,
  guardarMetaDiaria,
  obtenerIdsErroresPendientes,
  obtenerIntentos,
  obtenerMetaDiaria,
  type EstadisticasProgreso,
  type Logro,
} from '@/lib/progreso';
import Pomodoro from '@/components/Pomodoro';
import LogroModal from '@/components/LogroModal';
import { guardarPracticaPendiente } from '@/lib/practica-pendiente';
import { obtenerIdsPendientesHoy } from '@/lib/repaso-espaciado';

type Subarea = {
  id: number;
  slug: string;
  nombre: string;
  preguntasDisponibles: number;
};

const estadisticasIniciales: EstadisticasProgreso = {
  rachaDias: 0,
  preguntasHoy: 0,
  precisionPorSubarea: [],
};

const logrosIniciales: Logro[] = calcularLogros([]);
const FORMATO_DIA = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Mexico_City',
});

function mostrarCelebracionDeMeta() {
  const clave = `egel-study-platform:meta-cumplida:${FORMATO_DIA.format(new Date())}`;
  try {
    if (window.sessionStorage.getItem(clave)) return false;
    window.sessionStorage.setItem(clave, '1');
  } catch {
    return true;
  }
  return true;
}

export default function HoyDashboard({
  subareas,
  preguntaIds,
}: {
  subareas: Subarea[];
  preguntaIds: number[];
}) {
  const [estadisticas, setEstadisticas] = useState(estadisticasIniciales);
  const [logros, setLogros] = useState(logrosIniciales);
  const [erroresPendientes, setErroresPendientes] = useState(0);
  const [srPendientes, setSrPendientes] = useState(0);
  const [metaDiaria, setMetaDiaria] = useState(10);
  const [mostrarCelebracion, setMostrarCelebracion] = useState(false);
  const ultimoProgresoRef = useRef<number | null>(null);
  const metaDiariaRef = useRef(10);

  useEffect(() => {
    function actualizarProgreso() {
      const intentos = obtenerIntentos();
      const estadisticasActuales = calcularEstadisticas(intentos);
      const preguntasHoyPrevias = ultimoProgresoRef.current;
      const metaAlcanzada =
        estadisticasActuales.preguntasHoy >= metaDiariaRef.current;
      if (
        metaAlcanzada &&
        (preguntasHoyPrevias === null ||
          preguntasHoyPrevias < metaDiariaRef.current) &&
        mostrarCelebracionDeMeta()
      ) {
        setMostrarCelebracion(true);
      }
      ultimoProgresoRef.current = estadisticasActuales.preguntasHoy;
      setEstadisticas(estadisticasActuales);
      setLogros(calcularLogros(intentos));
      const preguntasDisponibles = new Set(preguntaIds);
      setErroresPendientes(
        obtenerIdsErroresPendientes(intentos).filter((id) =>
          preguntasDisponibles.has(id)
        ).length
      );
      setSrPendientes(
        obtenerIdsPendientesHoy().filter((id) => preguntasDisponibles.has(id))
          .length
      );
    }

    const frame = window.requestAnimationFrame(() => {
      const metaGuardada = obtenerMetaDiaria();
      metaDiariaRef.current = metaGuardada;
      setMetaDiaria(metaGuardada);
      actualizarProgreso();
    });
    window.addEventListener(
      'egel-study-platform:progreso-actualizado',
      actualizarProgreso
    );
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener(
        'egel-study-platform:progreso-actualizado',
        actualizarProgreso
      );
    };
  }, [preguntaIds]);

  const precisionPorSlug = new Map(
    estadisticas.precisionPorSubarea.map((resultado) => [
      resultado.subareaSlug,
      resultado,
    ])
  );
  const subareasPracticadas = subareas
    .map((subarea) => ({
      ...subarea,
      resultado: precisionPorSlug.get(subarea.slug),
    }))
    .filter((subarea) => (subarea.resultado?.total ?? 0) > 0);
  const recomendacionConIntentos = subareas
    .map((subarea) => ({
      ...subarea,
      resultado: precisionPorSlug.get(subarea.slug),
    }))
    .filter(
      (subarea) =>
        subarea.preguntasDisponibles > 0 &&
        subarea.resultado !== undefined &&
        subarea.resultado.total >= 3
    )
    .sort(
      (a, b) =>
        a.resultado!.precision - b.resultado!.precision ||
        a.nombre.localeCompare(b.nombre)
    )[0];
  const recomendacionInicial =
    recomendacionConIntentos ??
    [...subareas]
      .filter((subarea) => subarea.preguntasDisponibles > 0)
      .sort((a, b) => b.preguntasDisponibles - a.preguntasDisponibles)[0];

  const flecha = (
    <svg aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14m-6-6 6 6-6 6" />
    </svg>
  );

  return (
    <main className="min-h-screen bg-canvas">
      <header className="mx-auto max-w-3xl px-4 pb-2 pt-10 sm:px-6 sm:pt-14">
        <p className="eyebrow">Tu progreso</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink md:text-4xl">
          Hoy
        </h1>
        <p className="mt-2 text-base text-ink-muted">
          Un resumen de tus respuestas guardadas en este dispositivo.
        </p>
      </header>

      <div className="mx-auto max-w-3xl space-y-5 px-4 py-8 sm:px-6">
        <LogroModal
          abierto={mostrarCelebracion}
          titulo="¡Meta diaria cumplida!"
          mensaje="Tu constancia de hoy ya cuenta. Tómate un momento para reconocer el avance que hiciste."
          detalle={`${Math.min(estadisticas.preguntasHoy, metaDiaria)} de ${metaDiaria} preguntas completadas.`}
          textoBoton="Seguir avanzando"
          onClose={() => setMostrarCelebracion(false)}
        />
        <section
          className={`card p-6 transition-colors ${
            estadisticas.preguntasHoy >= metaDiaria
              ? 'border-success/40 bg-success-soft'
              : ''
          }`}
          aria-labelledby="meta-diaria-titulo"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="eyebrow mb-2">Tu objetivo de hoy</p>
              <h2
                id="meta-diaria-titulo"
                className="text-xl font-semibold text-ink"
              >
                Responde {metaDiaria} preguntas hoy
              </h2>
              {estadisticas.preguntasHoy >= metaDiaria && (
                <p className="mt-2 text-sm font-semibold text-success">
                  Meta cumplida
                  {estadisticas.preguntasHoy > metaDiaria &&
                    `: llevas ${estadisticas.preguntasHoy - metaDiaria} más. ¡Buen trabajo!`}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="mr-1 text-sm font-semibold tabular-nums text-ink">
                {estadisticas.preguntasHoy}/{metaDiaria}
              </span>
              <button
                type="button"
                onClick={() => {
                  const nuevaMeta = Math.max(1, metaDiaria - 1);
                  metaDiariaRef.current = nuevaMeta;
                  setMetaDiaria(nuevaMeta);
                  guardarMetaDiaria(nuevaMeta);
                }}
                className="btn btn-secondary h-10 w-10 p-0 text-lg"
                aria-label="Disminuir meta diaria"
              >
                −
              </button>
              <button
                type="button"
                onClick={() => {
                  const nuevaMeta = metaDiaria + 1;
                  metaDiariaRef.current = nuevaMeta;
                  setMetaDiaria(nuevaMeta);
                  guardarMetaDiaria(nuevaMeta);
                }}
                className="btn btn-secondary h-10 w-10 p-0 text-lg"
                aria-label="Aumentar meta diaria"
              >
                +
              </button>
            </div>
          </div>

          <div
            className="progress-track mt-5"
            role="progressbar"
            aria-label="Progreso de la meta diaria"
            aria-valuenow={Math.min(estadisticas.preguntasHoy, metaDiaria)}
            aria-valuemin={0}
            aria-valuemax={metaDiaria}
          >
            <div
              className={`progress-fill ${
                estadisticas.preguntasHoy >= metaDiaria ? 'bg-success' : ''
              }`}
              style={{
                width: `${Math.min(
                  100,
                  (estadisticas.preguntasHoy / metaDiaria) * 100
                )}%`,
              }}
            />
          </div>
        </section>

        <section className="card p-6 md:p-8">
          <p className="eyebrow mb-3 text-accent-ink">Recomendación de hoy</p>
          {recomendacionConIntentos ? (
            <>
              <h2 className="max-w-2xl text-2xl font-semibold tracking-tight text-ink">
                Hoy toca practicar {recomendacionConIntentos.nombre}
              </h2>
              <p className="mt-3 max-w-xl text-base leading-relaxed text-ink-muted">
                Tu precisión en esta subárea es de{' '}
                <strong className="font-semibold text-ink">
                  {recomendacionConIntentos.resultado!.precision}%
                </strong>
                , la más baja entre las que ya has practicado. Reforzarla puede
                ayudarte a avanzar.
              </p>
              <Link
                href="/simulador"
                onClick={() =>
                  guardarPracticaPendiente([recomendacionConIntentos.id])
                }
                className="btn btn-primary mt-6 min-h-12 px-6"
              >
                Practicar ahora
                {flecha}
              </Link>
            </>
          ) : recomendacionInicial ? (
            <>
              <h2 className="max-w-2xl text-2xl font-semibold tracking-tight text-ink">
                Empieza con {recomendacionInicial.nombre}
              </h2>
              <p className="mt-3 max-w-xl text-base leading-relaxed text-ink-muted">
                Tiene {recomendacionInicial.preguntasDisponibles} reactivos
                disponibles. Practica algunos y después podremos recomendarte
                una subárea según tus resultados.
              </p>
              <Link
                href="/simulador"
                onClick={() =>
                  guardarPracticaPendiente([recomendacionInicial.id])
                }
                className="btn btn-primary mt-6 min-h-12 px-6"
              >
                Practicar ahora
                {flecha}
              </Link>
            </>
          ) : (
            <p className="text-sm text-ink-muted">
              Aún no hay subáreas con preguntas aprobadas para practicar.
            </p>
          )}
        </section>

        <Pomodoro />

        <Link
          href="/repasar"
          className="card card-interactive group flex items-center justify-between gap-4 p-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <span>
            <span className="block text-base font-semibold text-ink">
              Repasar mis errores
            </span>
            <span className="mt-1 block text-sm text-ink-muted">
              {erroresPendientes}{' '}
              {erroresPendientes === 1
                ? 'pregunta pendiente'
                : 'preguntas pendientes'}
            </span>
          </span>
          <span className="flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-accent-ink">
            Repasar
            <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
          </span>
        </Link>

        {srPendientes > 0 && (
          <div className="card p-5">
            <div className="flex items-center justify-between gap-4">
              <span>
                <span className="block text-base font-semibold text-ink">
                  Repaso espaciado
                </span>
                <span className="mt-1 block text-sm text-ink-muted">
                  {srPendientes}{' '}
                  {srPendientes === 1
                    ? 'tarjeta pendiente hoy'
                    : 'tarjetas pendientes hoy'}
                </span>
              </span>
              <Link
                href="/repasar/sr"
                className="btn btn-primary whitespace-nowrap text-sm"
              >
                Repasar ahora
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        )}

        <section className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="card p-6">
            <p className="text-sm font-medium text-ink-muted">Racha de días</p>
            <p className="mt-2 text-4xl font-semibold tabular-nums text-ink">
              {estadisticas.rachaDias}
            </p>
            <p className="mt-1 text-sm text-ink-subtle">
              {estadisticas.rachaDias === 1 ? 'día consecutivo' : 'días consecutivos'}
            </p>
          </div>
          <div className="card p-6">
            <p className="text-sm font-medium text-ink-muted">
              Preguntas respondidas hoy
            </p>
            <p className="mt-2 text-4xl font-semibold tabular-nums text-ink">
              {estadisticas.preguntasHoy}
            </p>
            <p className="mt-1 text-sm text-ink-subtle">en banco y simuladores</p>
          </div>
        </section>

        <section className="card p-6">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-ink">Logros</h2>
            <p className="mt-1 text-sm text-ink-muted">
              Se desbloquean automáticamente con tu práctica.
            </p>
          </div>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {logros.map((logro) => (
              <li
                key={logro.id}
                className={`flex items-center gap-3 rounded-card border p-4 ${
                  logro.logrado
                    ? 'border-success/30 bg-success-soft'
                    : 'border-line bg-surface-muted'
                }`}
                aria-label={`${logro.nombre}: ${logro.logrado ? 'logrado' : 'pendiente'}`}
              >
                <span
                  className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full ${
                    logro.logrado
                      ? 'bg-success text-surface'
                      : 'border border-line bg-surface text-ink-subtle'
                  }`}
                  aria-hidden="true"
                >
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    {logro.logrado ? (
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="m5 12 4 4L19 6"
                      />
                    ) : (
                      <>
                        <rect
                          x="5"
                          y="10"
                          width="14"
                          height="11"
                          rx="2"
                          strokeWidth={1.8}
                        />
                        <path
                          strokeLinecap="round"
                          strokeWidth={1.8}
                          d="M8 10V7a4 4 0 0 1 8 0v3"
                        />
                      </>
                    )}
                  </svg>
                </span>
                <span className="min-w-0">
                  <span
                    className={`block text-sm font-semibold ${
                      logro.logrado ? 'text-ink' : 'text-ink-muted'
                    }`}
                  >
                    {logro.nombre}
                  </span>
                  <span className="mt-0.5 block text-xs text-ink-muted">
                    {logro.descripcion}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card p-6">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-ink">
              Precisión por subárea
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Porcentaje de respuestas correctas desde que empezaste a practicar.
            </p>
          </div>

          {subareasPracticadas.length > 0 ? (
            <ul className="space-y-4">
              {subareasPracticadas.map((subarea) => {
                const resultado = subarea.resultado;
                if (!resultado) return null;
                const precision = resultado.precision;
                return (
                  <li key={subarea.slug}>
                    <div className="mb-2 flex items-center justify-between gap-4">
                      <span className="text-sm font-medium text-ink">
                        {subarea.nombre}
                      </span>
                      <span className="whitespace-nowrap text-xs tabular-nums text-ink-muted">
                        {resultado
                          ? `${precision}% · ${resultado.total} respuestas`
                          : 'Sin respuestas'}
                      </span>
                    </div>
                    <div
                      className="progress-track"
                      role="progressbar"
                      aria-label={`Precisión en ${subarea.nombre}`}
                      aria-valuenow={precision}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className="progress-fill"
                        style={{ width: `${precision}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="rounded-card bg-surface-muted p-5 text-sm leading-relaxed text-ink-muted">
              Aún no hay datos. ¡Haz tu primer simulacro para ver tu progreso
              aquí!
            </p>
          )}
        </section>

        <Link
          href="/simulador"
          className="btn btn-primary min-h-12 w-full"
        >
          Continuar practicando
        </Link>
      </div>
    </main>
  );
}
