'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  calcularEstadisticas,
  obtenerIntentos,
  obtenerMetaDiaria,
  obtenerProgresoPorSubarea,
} from '@/lib/progreso';
import { guardarPracticaPendiente } from '@/lib/practica-pendiente';

const FORMATO_CLAVE_DIA = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Mexico_City',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const FORMATO_DIA_CORTO = new Intl.DateTimeFormat('es-MX', {
  timeZone: 'UTC',
  weekday: 'narrow',
});

function claveDia(fecha: Date) {
  const partes = FORMATO_CLAVE_DIA.formatToParts(fecha);
  const anio = partes.find((parte) => parte.type === 'year')?.value;
  const mes = partes.find((parte) => parte.type === 'month')?.value;
  const dia = partes.find((parte) => parte.type === 'day')?.value;
  return `${anio}-${mes}-${dia}`;
}

function desplazarDia(clave: string, cantidad: number) {
  const [anio, mes, dia] = clave.split('-').map(Number);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia + cantidad, 12));
  return [
    fecha.getUTCFullYear(),
    String(fecha.getUTCMonth() + 1).padStart(2, '0'),
    String(fecha.getUTCDate()).padStart(2, '0'),
  ].join('-');
}

function etiquetaDia(clave: string) {
  const [anio, mes, dia] = clave.split('-').map(Number);
  return FORMATO_DIA_CORTO.format(new Date(Date.UTC(anio, mes - 1, dia, 12)));
}

type Subarea = {
  id: number;
  slug: string;
  nombre: string;
  area: string;
  tieneContenido: boolean;
  lecciones: number;
  preguntas: number;
};

export default function FocusDashboard({
  subareas,
}: {
  subareas: Subarea[];
}) {
  const [subareasPracticadas, setSubareasPracticadas] = useState(0);
  const [rachaDias, setRachaDias] = useState(0);
  const [preguntasHoy, setPreguntasHoy] = useState(0);
  const [metaDiaria, setMetaDiaria] = useState(10);
  const [diasActivos, setDiasActivos] = useState<string[]>([]);
  const [mostrarTodas, setMostrarTodas] = useState(false);
  const [precisionPorSlug, setPrecisionPorSlug] = useState<Record<string, number>>(
    {}
  );
  const [ultimaSubareaSlug, setUltimaSubareaSlug] = useState<string | null>(
    null
  );

  useEffect(() => {
    function actualizarProgreso() {
      const intentos = obtenerIntentos();
      const estadisticas = calcularEstadisticas(intentos);
      const ultimoIntento = [...intentos].sort(
        (a, b) => Date.parse(b.fecha) - Date.parse(a.fecha)
      )[0];
      const hoy = claveDia(new Date());
      const diasRecientes = Array.from({ length: 7 }, (_, indice) =>
        desplazarDia(hoy, indice - 6)
      );

      setRachaDias(estadisticas.rachaDias);
      setPreguntasHoy(estadisticas.preguntasHoy);
      setMetaDiaria(obtenerMetaDiaria());
      setPrecisionPorSlug(
        Object.fromEntries(
          obtenerProgresoPorSubarea().map((resultado) => [
            resultado.subareaSlug,
            resultado.precision,
          ])
        )
      );
      setUltimaSubareaSlug(ultimoIntento?.subareaSlug ?? null);
      setDiasActivos(
        intentos
          .filter((intento) =>
            diasRecientes.includes(claveDia(new Date(intento.fecha)))
          )
          .map((intento) => claveDia(new Date(intento.fecha)))
      );

      const slugsPracticados = new Set(
        intentos.map((intento) => intento.subareaSlug)
      );
      setSubareasPracticadas(
        subareas.filter((subarea) => slugsPracticados.has(subarea.slug)).length
      );
    }

    actualizarProgreso();
    window.addEventListener(
      'egel-study-platform:progreso-actualizado',
      actualizarProgreso
    );
    return () =>
      window.removeEventListener(
        'egel-study-platform:progreso-actualizado',
        actualizarProgreso
      );
  }, [subareas]);

  const totalSubareas = subareas.length;
  const porcentaje =
    totalSubareas > 0
      ? Math.round((subareasPracticadas / totalSubareas) * 100)
      : 0;
  const subareasConContenido = subareas.filter(
    (subarea) => subarea.tieneContenido
  ).length;
  const subareasPorUrgencia = subareas
    .filter((subarea) => subarea.tieneContenido)
    .sort(
      (a, b) =>
        (precisionPorSlug[a.slug] ?? 0) - (precisionPorSlug[b.slug] ?? 0)
    );
  const subareasVisibles = mostrarTodas
    ? subareas
    : subareasPorUrgencia.slice(0, 3);
  const porcentajeMeta =
    metaDiaria > 0 ? Math.min(100, (preguntasHoy / metaDiaria) * 100) : 0;
  const subareaReciente = subareas.find(
    (subarea) =>
      subarea.slug === ultimaSubareaSlug &&
      subarea.tieneContenido &&
      subarea.preguntas > 0
  );
  const subareaParaContinuar =
    subareaReciente ??
    [...subareas]
      .filter((subarea) => subarea.tieneContenido && subarea.preguntas > 0)
      .sort((a, b) => b.preguntas - a.preguntas)[0];
  const colorMeta =
    porcentajeMeta >= 100
      ? 'var(--success)'
      : 'var(--accent)';
  const diasRecientes = Array.from({ length: 7 }, (_, indice) => {
    const fecha = desplazarDia(claveDia(new Date()), indice - 6);
    return {
      fecha,
      etiqueta: etiquetaDia(fecha),
      activo: diasActivos.includes(fecha),
    };
  });

  return (
    <main className="bg-canvas min-h-screen">
      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-7 md:py-16 lg:px-8">
        <section
          aria-label="Tu espacio de estudio"
          className="grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(300px,0.8fr)]"
        >
          <div className="card dashboard-card dashboard-enter relative min-h-[300px] overflow-hidden rounded-card p-7 sm:p-9 lg:p-12">
            <div className="relative flex h-full flex-col items-start justify-center">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-ink/80">
                EGEL Plus ICOMPU
              </p>
              <h1 className="mt-4 max-w-2xl text-4xl font-semibold leading-[1.08] tracking-tight text-ink sm:text-5xl">
                Cada sesión te acerca a tu meta.
              </h1>
              <p className="mt-5 max-w-xl text-sm leading-7 text-ink-muted sm:text-base">
                Avanza a tu ritmo, celebra cada respuesta y construye un hábito
                que te acerque al EGEL.
              </p>

              <Link
                href="/simulador"
                onClick={() => {
                  if (subareaParaContinuar) {
                    guardarPracticaPendiente([subareaParaContinuar.id]);
                  }
                }}
                className="dashboard-action group relative mt-8 inline-flex min-h-14 w-full items-center justify-center gap-3 overflow-hidden rounded-card bg-accent px-7 py-4 text-base font-bold text-on-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent sm:w-auto sm:text-lg"
              >
                <span className="pointer-events-none absolute inset-0 bg-surface-muted opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
                <span className="relative">Continuar estudiando</span>
                <svg
                  aria-hidden="true"
                  className="relative h-5 w-5 transition-transform duration-200 group-hover:translate-x-1"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 12h14m-6-6 6 6-6 6"
                  />
                </svg>
              </Link>
            </div>
          </div>

          <aside
            aria-label="Tu actividad de estudio"
            className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1"
          >
            <div className="card dashboard-card dashboard-enter dashboard-enter-delay-1 rounded-card p-6 sm:col-span-2 lg:col-span-1">
              <div className="flex items-center gap-4">
                <span
                  aria-hidden="true"
                  className="dashboard-streak-icon flex h-14 w-14 shrink-0 items-center justify-center rounded-card bg-warning-soft text-warning "
                >
                  <svg
                    className="h-8 w-8"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.8}
                      d="M12 22a7 7 0 0 0 7-7c0-2.4-1.1-4.3-3-6-.1 2-1.4 3-2 3-1-4-3.5-6.5-6-8 0 3-1 4.5-2 6-1 1.5-2 3-2 5a8 8 0 0 0 8 7Z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.8}
                      d="M12 22a4 4 0 0 0 4-4c0-1.3-.6-2.3-1.7-3.3-.1 1.1-.8 1.7-1.3 1.7-.6-2-1.8-3.1-3-3.9 0 1.7-.6 2.7-1.2 3.6-.5.7-.8 1.3-.8 2a4 4 0 0 0 4 3.9Z"
                    />
                  </svg>
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                    {rachaDias > 0 ? 'Racha actual' : 'Empieza hoy'}
                  </p>
                  <p className="mt-1 text-3xl font-bold tabular-nums text-ink">
                    {rachaDias}
                    <span className="ml-2 text-sm font-medium text-ink-muted">
                      {rachaDias === 1 ? 'día' : 'días'}
                    </span>
                  </p>
                </div>
              </div>

              <div
                className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-4"
                aria-label="Actividad de los últimos siete días"
              >
                <p className="text-xs text-ink-muted">Últimos 7 días</p>
                <div className="flex gap-1.5">
                  {diasRecientes.map((dia) => (
                    <span
                      key={dia.fecha}
                      title={`${dia.fecha}: ${dia.activo ? 'estudiaste' : 'sin actividad'}`}
                      aria-label={`${dia.etiqueta}: ${dia.activo ? 'estudiaste' : 'sin actividad'}`}
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-semibold ${
                        dia.activo
                          ? 'bg-success text-surface '
                          : 'bg-surface-muted text-ink-muted'
                      }`}
                    >
                      {dia.etiqueta}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="card dashboard-card dashboard-enter dashboard-enter-delay-2 flex items-center gap-5 rounded-card p-6">
              <div
                className="relative grid h-24 w-24 shrink-0 place-items-center"
                role="progressbar"
                aria-label="Progreso de tu objetivo diario"
                aria-valuenow={Math.min(preguntasHoy, metaDiaria)}
                aria-valuemin={0}
                aria-valuemax={Math.max(1, metaDiaria)}
              >
                <svg
                  className="absolute inset-0 h-full w-full -rotate-90"
                  viewBox="0 0 48 48"
                  aria-hidden="true"
                >
                  <circle
                    cx="24"
                    cy="24"
                    r="22"
                    fill="none"
                    stroke="var(--line)"
                    strokeWidth="3"
                  />
                  <circle
                    cx="24"
                    cy="24"
                    r="22"
                    fill="none"
                    stroke={colorMeta}
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeDasharray="138.23"
                    strokeDashoffset={138.23 * (1 - porcentajeMeta / 100)}
                    className="transition-[stroke-dashoffset] duration-[900ms] ease-out"
                  />
                </svg>
                <span className="text-sm font-bold tabular-nums text-ink">
                  {Math.round(porcentajeMeta)}%
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                  Meta diaria
                </p>
                <p className="mt-2 text-xl font-semibold tracking-tight text-ink">
                  {preguntasHoy}
                  <span className="text-sm font-medium text-ink-muted">
                    {' '}
                    / {metaDiaria}
                  </span>
                </p>
                <p className="mt-1 text-xs text-ink-muted">preguntas respondidas</p>
              </div>
            </div>
          </aside>
        </section>

        <section
          aria-labelledby="avance-titulo"
          className="mt-12 grid gap-5 md:grid-cols-[1.15fr_0.85fr]"
        >
          <div className="card dashboard-card dashboard-enter dashboard-enter-delay-3 rounded-card p-6 sm:p-7">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-subtle">
                  Tu avance de práctica
                </p>
                <h2
                  id="avance-titulo"
                  className="mt-2 text-2xl font-semibold tracking-tight text-ink"
                >
                  {subareasPracticadas} de {totalSubareas} subáreas
                </h2>
              </div>
              <span className="text-xl font-semibold tabular-nums text-accent-ink">
                {porcentaje}%
              </span>
            </div>
            <div
              className="mt-5 h-2 overflow-hidden rounded-full bg-surface-muted"
              role="progressbar"
              aria-label="Subáreas practicadas"
              aria-valuenow={subareasPracticadas}
              aria-valuemin={0}
              aria-valuemax={Math.max(1, totalSubareas)}
            >
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-200 ease-out"
                style={{ width: `${porcentaje}%` }}
              />
            </div>
            <p className="mt-3 text-xs leading-relaxed text-ink-subtle">
              Subáreas en las que ya has respondido preguntas en este
              dispositivo.
            </p>
          </div>

          <div className="card dashboard-card dashboard-enter dashboard-enter-delay-4 flex items-center gap-4 rounded-card p-6 sm:p-7">
            <span
              aria-hidden="true"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-card bg-success-soft text-success"
            >
              <svg
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.8}
                  d="M12 6v12m6-6H6"
                />
              </svg>
            </span>
            <div>
              <p className="text-2xl font-semibold tabular-nums text-ink">
                {subareasConContenido}
                <span className="text-base font-medium text-ink-subtle">
                  {' '}
                  / {totalSubareas}
                </span>
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                subáreas con material disponible
              </p>
            </div>
          </div>
        </section>

        <section
          className="mt-16 dashboard-enter dashboard-enter-delay-3"
          aria-labelledby="mapa-titulo"
        >
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-subtle">
                Mapa de estudio
              </p>
              <h2
                id="mapa-titulo"
                className="mt-1 text-xl font-semibold tracking-tight text-ink"
              >
                Tus subáreas
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                {mostrarTodas
                  ? 'Explora el temario completo.'
                  : 'Empieza por los temas que más necesitan práctica.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-ink-muted">
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-success" />
                Con contenido
              </span>
              <button
                type="button"
                onClick={() => setMostrarTodas((mostrar) => !mostrar)}
                className="min-h-12 rounded-lg px-3 py-2 font-semibold text-accent-ink transition-colors duration-150 hover:bg-accent-soft hover:text-accent-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                aria-expanded={mostrarTodas}
              >
                {mostrarTodas ? 'Mostrar menos' : 'Ver todas las subáreas'}
              </button>
            </div>
          </div>

          {subareas.length > 0 ? (
            subareasVisibles.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                {subareasVisibles.map((subarea) => {
                  const precision = precisionPorSlug[subarea.slug] ?? 0;
                  const practicada = subarea.slug in precisionPorSlug;
                  const perimetro = 100.53;
                  const desplazamiento =
                    perimetro * (1 - precision / 100);
                  const indice = subareas.findIndex(
                    (elemento) => elemento.slug === subarea.slug
                  );

                  return (
                    <Link
                      key={subarea.slug}
                      href={`/subarea/${subarea.slug}`}
                      aria-disabled={!subarea.tieneContenido}
                      aria-label={`${subarea.nombre}, ${
                        subarea.tieneContenido
                          ? `${subarea.lecciones} lecciones y ${subarea.preguntas} preguntas`
                          : 'sin contenido todavía'
                      }${
                        !practicada
                          ? ''
                          : `, ${precision}% de respuestas correctas`
                      }`}
                      className={`dashboard-map-card dashboard-enter group min-h-28 rounded-card p-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                        subarea.tieneContenido
                          ? 'border-line text-ink hover:border-accent/25 hover:bg-accent-soft'
                          : 'border-line opacity-50'
                      }`}
                      style={{
                        animationDelay: `${230 + Math.min(indice, 6) * 45}ms`,
                      }}
                      onClick={(event) => {
                        if (!subarea.tieneContenido) event.preventDefault();
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold tabular-nums text-ink-subtle">
                          {String(indice + 1).padStart(2, '0')}
                        </span>
                        <span
                          className="relative grid h-10 w-10 shrink-0 place-items-center"
                          role="img"
                          aria-label={
                            !practicada
                              ? `${subarea.nombre}: aún no practicada`
                              : `${subarea.nombre}: ${precision}% de respuestas correctas`
                          }
                        >
                          <svg
                            className="absolute inset-0 h-full w-full -rotate-90"
                            viewBox="0 0 40 40"
                            aria-hidden="true"
                          >
                            <circle
                              cx="20"
                              cy="20"
                              r="16"
                              fill="none"
                              stroke="var(--line)"
                              strokeWidth="3"
                            />
                            <circle
                              cx="20"
                              cy="20"
                              r="16"
                              fill="none"
                              stroke={practicada ? 'var(--success)' : 'transparent'}
                              strokeWidth="3"
                              strokeLinecap="round"
                              strokeDasharray={perimetro}
                              strokeDashoffset={desplazamiento}
                              className="transition-[stroke-dashoffset] duration-200 ease-out"
                            />
                          </svg>
                          <span className="text-[9px] font-bold tabular-nums text-ink-muted">
                            {precision}%
                          </span>
                        </span>
                      </div>
                      <p className="mt-3 line-clamp-2 text-sm font-medium leading-snug text-ink-muted transition-colors duration-150 group-hover:text-ink">
                        {subarea.nombre}
                      </p>
                      <p className="mt-1 truncate text-[11px] text-ink-subtle">
                        {subarea.area}
                      </p>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <p className="card rounded-card p-6 text-sm text-ink-muted">
                Aún no hay subáreas con material disponible. Puedes consultar el
                temario completo con “Ver todas”.
              </p>
            )
          ) : (
            <p className="card rounded-card p-6 text-sm text-ink-muted">
              Aún no hay subáreas en el temario.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
