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

  return (
    <main className="bg-ios-canvas min-h-screen">
      <header className="glass-nav">
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-2">
            Tu progreso
          </p>
          <h1 className="text-3xl md:text-4xl font-bold text-slate-100 tracking-tight">
            Hoy
          </h1>
          <p className="text-sm text-slate-300 mt-2">
            Un resumen de tus respuestas guardadas en este dispositivo.
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        <LogroModal
          abierto={mostrarCelebracion}
          titulo="¡Meta diaria cumplida!"
          mensaje="Tu constancia de hoy ya cuenta. Tómate un momento para reconocer el avance que hiciste."
          detalle={`${Math.min(estadisticas.preguntasHoy, metaDiaria)} de ${metaDiaria} preguntas completadas.`}
          textoBoton="Seguir avanzando"
          onClose={() => setMostrarCelebracion(false)}
        />
        <section
          className={`glass-card-strong rounded-[22px] p-6 transition-colors ${
            estadisticas.preguntasHoy >= metaDiaria
              ? 'border-emerald-400/40 bg-emerald-400/[0.1] shadow-[0_0_32px_rgba(52,211,153,0.12)]'
              : ''
          }`}
          aria-labelledby="meta-diaria-titulo"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-2">
                Tu objetivo de hoy
              </p>
              <h2
                id="meta-diaria-titulo"
                className="text-xl font-semibold text-slate-100"
              >
                Responde {metaDiaria} preguntas hoy
              </h2>
              {estadisticas.preguntasHoy >= metaDiaria && (
                <p className="mt-2 text-sm font-semibold text-emerald-300">
                  Meta cumplida
                  {estadisticas.preguntasHoy > metaDiaria &&
                    `: llevas ${estadisticas.preguntasHoy - metaDiaria} más. ¡Buen trabajo!`}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-200">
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
                className="h-9 w-9 rounded-full bg-slate-700/80 text-slate-100 font-semibold hover:bg-slate-600 tap-scale"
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
                className="h-9 w-9 rounded-full bg-slate-700/80 text-slate-100 font-semibold hover:bg-slate-600 tap-scale"
                aria-label="Aumentar meta diaria"
              >
                +
              </button>
            </div>
          </div>

          <div
            className="mt-5 h-3 rounded-full bg-slate-700/80 overflow-hidden"
            role="progressbar"
            aria-label="Progreso de la meta diaria"
            aria-valuenow={Math.min(estadisticas.preguntasHoy, metaDiaria)}
            aria-valuemin={0}
            aria-valuemax={metaDiaria}
          >
            <div
              className={`h-full rounded-full transition-[width] duration-300 ${
                estadisticas.preguntasHoy >= metaDiaria
                  ? 'bg-gradient-to-r from-emerald-400 to-cyan-300 shadow-[0_0_16px_rgba(52,211,153,0.65)]'
                  : estadisticas.preguntasHoy / metaDiaria >= 0.75
                    ? 'bg-gradient-to-r from-violet-400 via-cyan-300 to-emerald-300 shadow-[0_0_14px_rgba(34,211,238,0.42)]'
                    : 'bg-gradient-to-r from-blue-400 to-violet-400'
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

        <section className="relative isolate overflow-hidden glass-elevated rounded-[30px] border-2 border-[#007AFF]/20 p-7 md:p-9">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,rgba(0,122,255,0.14),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(88,86,214,0.10),transparent_55%)]"
          />
          <p className="text-xs font-semibold text-cyan-300 uppercase tracking-widest mb-3">
            Recomendación de hoy
          </p>
          {recomendacionConIntentos ? (
            <>
              <h2 className="max-w-2xl text-2xl md:text-3xl font-semibold text-slate-100 tracking-tight">
                Hoy toca practicar {recomendacionConIntentos.nombre}
              </h2>
              <p className="text-sm md:text-base text-slate-300 mt-3 max-w-xl leading-relaxed">
                Tu precisión en esta subárea es de{' '}
                <strong                 className="text-white">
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
                className="interactive-glow inline-flex min-h-14 items-center justify-center gap-3 mt-6 rounded-2xl bg-gradient-to-r from-indigo-500 to-violet-500 px-7 py-4 text-base font-semibold text-white shadow-[0_12px_32px_-12px_rgba(99,102,241,0.55)] transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] hover:-translate-y-0.5 hover:shadow-[0_16px_36px_-12px_rgba(139,92,246,0.55)] active:scale-[0.97]"
              >
                Practicar ahora
                <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14m-6-6 6 6-6 6" />
                </svg>
              </Link>
            </>
          ) : recomendacionInicial ? (
            <>
              <h2 className="max-w-2xl text-2xl md:text-3xl font-semibold text-slate-100 tracking-tight">
                Empieza con {recomendacionInicial.nombre}
              </h2>
              <p className="text-sm md:text-base text-slate-300 mt-3 max-w-xl leading-relaxed">
                Tiene {recomendacionInicial.preguntasDisponibles} reactivos
                disponibles. Practica algunos y después podremos recomendarte
                una subárea según tus resultados.
              </p>
              <Link
                href="/simulador"
                onClick={() =>
                  guardarPracticaPendiente([recomendacionInicial.id])
                }
                className="interactive-glow inline-flex min-h-14 items-center justify-center gap-3 mt-6 rounded-2xl bg-gradient-to-r from-indigo-500 to-violet-500 px-7 py-4 text-base font-semibold text-white shadow-[0_12px_32px_-12px_rgba(99,102,241,0.55)] transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] hover:-translate-y-0.5 hover:shadow-[0_16px_36px_-12px_rgba(139,92,246,0.55)] active:scale-[0.97]"
              >
                Practicar ahora
                <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14m-6-6 6 6-6 6" />
                </svg>
              </Link>
            </>
          ) : (
            <p className="text-sm text-slate-300">
              Aún no hay subáreas con preguntas aprobadas para practicar.
            </p>
          )}
        </section>

        <Pomodoro />

        <Link
          href="/repasar"
          className="flex items-center justify-between gap-4 glass-card-strong rounded-[24px] p-5 transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] hover:-translate-y-0.5 hover:border-[#007AFF]/25 hover:shadow-[0_14px_36px_-16px_rgba(0,0,0,0.18)] group"
        >
          <span>
            <span className="block text-base font-semibold text-slate-100 group-hover:text-cyan-200 transition-colors">
              Repasar mis errores
            </span>
            <span className="block text-sm text-slate-300 mt-1">
              {erroresPendientes}{' '}
              {erroresPendientes === 1
                ? 'pregunta pendiente'
                : 'preguntas pendientes'}
            </span>
          </span>
          <span className="flex items-center gap-2 text-cyan-300 text-sm font-semibold whitespace-nowrap">
            Repasar
            <span aria-hidden="true">→</span>
          </span>
        </Link>

        {srPendientes > 0 && (
          <div className="glass-card-strong rounded-[24px] p-5 border border-violet-400/20 bg-violet-400/[0.04]">
            <div className="flex items-center justify-between gap-4">
              <span>
                <span className="block text-base font-semibold text-slate-100">
                  Repaso espaciado
                </span>
                <span className="block text-sm text-slate-300 mt-1">
                  {srPendientes}{' '}
                  {srPendientes === 1
                    ? 'tarjeta pendiente hoy'
                    : 'tarjetas pendientes hoy'}
                </span>
              </span>
              <Link
                href="/repasar/sr"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 px-4 text-sm font-semibold text-white shadow-md shadow-violet-500/20 transition-all hover:brightness-110 active:scale-[0.97] whitespace-nowrap"
              >
                Repasar ahora
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        )}

        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="glass-card-strong rounded-[22px] p-6">
            <p className="text-sm font-medium text-slate-300">Racha de días</p>
            <p className="text-4xl font-bold text-[#5856D6] mt-2">
              {estadisticas.rachaDias}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              {estadisticas.rachaDias === 1 ? 'día consecutivo' : 'días consecutivos'}
            </p>
          </div>
          <div className="glass-card-strong rounded-[22px] p-6">
            <p className="text-sm font-medium text-slate-300">
              Preguntas respondidas hoy
            </p>
            <p className="text-4xl font-bold text-[#007AFF] mt-2">
              {estadisticas.preguntasHoy}
            </p>
            <p className="text-xs text-slate-400 mt-1">en banco y simuladores</p>
          </div>
        </section>

        <section className="glass-card-strong rounded-[22px] p-6">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-slate-100">Logros</h2>
            <p className="text-sm text-slate-300 mt-1">
              Se desbloquean automáticamente con tu práctica.
            </p>
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {logros.map((logro) => (
              <li
                key={logro.id}
                className={`flex items-center gap-3 rounded-2xl border p-4 transition-colors ${
                  logro.logrado
                    ? 'border-[#007AFF]/15 bg-[#007AFF]/[0.04]'
                    : 'border-black/[0.06] bg-black/[0.02]'
                }`}
                aria-label={`${logro.nombre}: ${logro.logrado ? 'logrado' : 'pendiente'}`}
              >
                <span
                  className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl text-2xl ${
                    logro.logrado
                      ? 'bg-[#007AFF]/10 text-[#007AFF]'
                      : 'bg-black/[0.05] grayscale opacity-45'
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
                      logro.logrado ? 'text-slate-100' : 'text-slate-400'
                    }`}
                  >
                    {logro.nombre}
                  </span>
                  <span
                    className={`mt-0.5 block text-xs ${
                      logro.logrado ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {logro.descripcion}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="glass-card-strong rounded-[22px] p-6">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-slate-100">
              Precisión por subárea
            </h2>
            <p className="text-sm text-slate-300 mt-1">
              Porcentaje de respuestas correctas desde que empezaste a practicar.
            </p>
          </div>

          {subareasPracticadas.length > 0 ? (
            <ul className="space-y-4">
              {subareasPracticadas.map((subarea, index) => {
                const resultado = subarea.resultado;
                if (!resultado) return null;
                const precision = resultado.precision;
                return (
                  <li key={subarea.slug}>
                    <div className="flex items-center justify-between gap-4 mb-2">
                      <span className="text-sm font-medium text-slate-200">
                        {subarea.nombre}
                      </span>
                      <span className="text-xs text-slate-300 whitespace-nowrap">
                        {resultado
                          ? `${precision}% · ${resultado.total} respuestas`
                          : 'Sin respuestas'}
                      </span>
                    </div>
                    <div
                      className="h-2 bg-black/[0.06] rounded-full overflow-hidden"
                      role="progressbar"
                      aria-label={`Precisión en ${subarea.nombre}`}
                      aria-valuenow={precision}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className={`h-full rounded-full bg-gradient-to-r transition-all ${
                          index % 2 === 0
                            ? 'from-cyan-400 via-blue-500 to-violet-500'
                            : 'from-emerald-400 via-teal-400 to-cyan-400'
                        }`}
                        style={{ width: `${precision}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="rounded-2xl border border-cyan-300/15 bg-cyan-300/[0.06] p-5 text-sm leading-relaxed text-slate-300">
              Aún no hay datos. ¡Haz tu primer simulacro para ver tu progreso
              aquí!
            </p>
          )}
        </section>

        <Link
          href="/simulador"
          className="flex items-center justify-center w-full bg-gradient-to-r from-[#007AFF] to-[#5856D6] hover:opacity-95 text-white text-base font-semibold py-4 rounded-2xl tap-scale shadow-lg shadow-[#007AFF]/20 transition-opacity"
        >
          Continuar practicando
        </Link>
      </div>
    </main>
  );
}
