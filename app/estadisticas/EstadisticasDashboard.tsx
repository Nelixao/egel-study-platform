'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  calcularEstadisticas,
  obtenerIntentos,
  type Intento,
} from '@/lib/progreso';
import { guardarPracticaPendiente } from '@/lib/practica-pendiente';

type Subarea = {
  id: number;
  nombre: string;
  slug: string;
};

type Pregunta = {
  id: number;
  enunciado: string;
};

type ActividadDiaria = {
  clave: string;
  etiqueta: string;
  total: number;
};

const ZONA_HORARIA = 'America/Mexico_City';
const FORMATEADOR_DIA = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA_HORARIA,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const FORMATEADOR_DIA_CORTO = new Intl.DateTimeFormat('es-MX', {
  timeZone: 'UTC',
  weekday: 'short',
});

function obtenerClaveDia(fecha: Date): string {
  const partes = FORMATEADOR_DIA.formatToParts(fecha);
  const anio = partes.find((parte) => parte.type === 'year')?.value;
  const mes = partes.find((parte) => parte.type === 'month')?.value;
  const dia = partes.find((parte) => parte.type === 'day')?.value;
  return `${anio}-${mes}-${dia}`;
}

function desplazarDia(clave: string, cantidad: number): string {
  const [anio, mes, dia] = clave.split('-').map(Number);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia + cantidad, 12));
  return [
    fecha.getUTCFullYear(),
    String(fecha.getUTCMonth() + 1).padStart(2, '0'),
    String(fecha.getUTCDate()).padStart(2, '0'),
  ].join('-');
}

function etiquetaDia(clave: string): string {
  const [anio, mes, dia] = clave.split('-').map(Number);
  return FORMATEADOR_DIA_CORTO.format(
    new Date(Date.UTC(anio, mes - 1, dia, 12))
  ).replace('.', '');
}

function obtenerColorPrecision(precision: number) {
  if (precision < 50) {
    return {
      texto: 'text-danger',
      fondo: 'bg-danger',
      etiqueta: 'Reforzar',
    };
  }
  if (precision <= 80) {
    return {
      texto: 'text-warning',
      fondo: 'bg-warning',
      etiqueta: 'En progreso',
    };
  }
  return {
    texto: 'text-success',
    fondo: 'bg-success',
    etiqueta: 'Dominada',
  };
}

/** Días de calendario (hoy incluido) que cuentan como intentos recientes. */
const DIAS_RECIENTES = 3;

/** Aciertos y total por subárea de los intentos de los últimos días. */
function calcularRecientes(intentos: Intento[]) {
  const desde = desplazarDia(obtenerClaveDia(new Date()), -(DIAS_RECIENTES - 1));
  const porSlug = new Map<string, { correctas: number; total: number }>();
  for (const intento of intentos) {
    const fecha = new Date(intento.fecha);
    if (Number.isNaN(fecha.getTime()) || obtenerClaveDia(fecha) < desde) continue;
    const resultado = porSlug.get(intento.subareaSlug) ?? { correctas: 0, total: 0 };
    resultado.total += 1;
    if (intento.correcta) resultado.correctas += 1;
    porSlug.set(intento.subareaSlug, resultado);
  }
  return porSlug;
}

/** Orden ascendente con los valores nulos al final. */
function compararNulosAlFinal(a: number | null, b: number | null) {
  if (a === null) return b === null ? 0 : 1;
  if (b === null) return -1;
  return a - b;
}

function calcularActividad(intentos: Intento[]): ActividadDiaria[] {
  const hoy = obtenerClaveDia(new Date());
  const totalesPorDia = new Map<string, number>();

  for (const intento of intentos) {
    const clave = obtenerClaveDia(new Date(intento.fecha));
    totalesPorDia.set(clave, (totalesPorDia.get(clave) ?? 0) + 1);
  }

  return Array.from({ length: 7 }, (_, indice) => {
    const clave = desplazarDia(hoy, indice - 6);
    return {
      clave,
      etiqueta: etiquetaDia(clave),
      total: totalesPorDia.get(clave) ?? 0,
    };
  });
}

export default function EstadisticasDashboard({
  subareas,
  preguntas,
}: {
  subareas: Subarea[];
  preguntas: Pregunta[];
}) {
  const [intentos, setIntentos] = useState<Intento[] | null>(null);

  useEffect(() => {
    function actualizarIntentos() {
      setIntentos(obtenerIntentos());
    }

    actualizarIntentos();
    window.addEventListener(
      'egel-study-platform:progreso-actualizado',
      actualizarIntentos
    );
    window.addEventListener('storage', actualizarIntentos);
    return () => {
      window.removeEventListener(
        'egel-study-platform:progreso-actualizado',
        actualizarIntentos
      );
      window.removeEventListener('storage', actualizarIntentos);
    };
  }, []);

  const intentosActuales = useMemo(() => intentos ?? [], [intentos]);
  const estadisticas = useMemo(() => {
    const total = intentosActuales.length;
    const correctas = intentosActuales.filter((intento) => intento.correcta).length;
    const porSlug = new Map(
      calcularEstadisticas(intentosActuales).precisionPorSubarea.map((resultado) => [
        resultado.subareaSlug,
        resultado,
      ])
    );
    const recientesPorSlug = calcularRecientes(intentosActuales);
    const porSubarea = subareas
      .map((subarea) => {
        const resultado = porSlug.get(subarea.slug);
        const totalSubarea = resultado?.total ?? 0;
        const aciertos = resultado?.correctas ?? 0;
        const precision =
          totalSubarea > 0 ? Math.round((aciertos / totalSubarea) * 100) : null;
        const reciente = recientesPorSlug.get(subarea.slug);
        const precisionReciente = reciente
          ? Math.round((reciente.correctas / reciente.total) * 100)
          : null;

        return {
          ...subarea,
          aciertos,
          fallos: totalSubarea - aciertos,
          total: totalSubarea,
          precision,
          precisionReciente,
          totalReciente: reciente?.total ?? 0,
        };
      })
      // Por precisión reciente (menor primero); sin intentos recientes, por la
      // histórica; sin ningún intento, al final.
      .sort(
        (a, b) =>
          compararNulosAlFinal(a.precisionReciente, b.precisionReciente) ||
          compararNulosAlFinal(a.precision, b.precision) ||
          a.nombre.localeCompare(b.nombre, 'es')
      );

    const intentosPorPregunta = new Map<
      number,
      { total: number; fallidas: number }
    >();
    for (const intento of intentosActuales) {
      if (intento.preguntaId === undefined) continue;
      const resultado = intentosPorPregunta.get(intento.preguntaId) ?? {
        total: 0,
        fallidas: 0,
      };
      resultado.total += 1;
      if (!intento.correcta) resultado.fallidas += 1;
      intentosPorPregunta.set(intento.preguntaId, resultado);
    }

    const enunciadoPorId = new Map(
      preguntas.map((pregunta) => [pregunta.id, pregunta.enunciado])
    );
    const preguntasFalladas = Array.from(intentosPorPregunta, ([id, resultado]) => ({
      id,
      enunciado:
        enunciadoPorId.get(id) ?? `Pregunta #${id} no disponible en el banco actual`,
      ...resultado,
    }))
      .filter((pregunta) => pregunta.fallidas > 0)
      .sort(
        (a, b) =>
          b.fallidas - a.fallidas ||
          b.total - a.total ||
          a.id - b.id
      );

    return {
      total,
      correctas,
      precision: total > 0 ? Math.round((correctas / total) * 100) : 0,
      rachaDias: calcularEstadisticas(intentosActuales).rachaDias,
      porSubarea,
      preguntasFalladas,
      actividad: calcularActividad(intentosActuales),
    };
  }, [intentosActuales, preguntas, subareas]);

  if (intentos === null) {
    return (
      <main className="min-h-screen bg-canvas px-4 py-16">
        <div className="mx-auto max-w-6xl animate-pulse">
          <div className="h-8 w-56 rounded-lg bg-surface-muted" />
          <div className="mt-8 h-48 rounded-card bg-surface-muted" />
        </div>
      </main>
    );
  }

  if (intentosActuales.length === 0) {
    return (
      <main className="min-h-screen bg-canvas px-4 py-12 sm:px-6 sm:py-16">
        <div className="mx-auto flex min-h-[55vh] max-w-3xl items-center justify-center">
          <section className="card w-full rounded-card px-6 py-12 text-center sm:px-12">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-card border border-accent/15 bg-accent-soft text-accent-ink">
              <svg
                className="h-8 w-8"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  d="M4 19V5m0 14h17M8 15v-4m4 4V7m4 8v-6m4 6V4"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <h1 className="mt-6 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Tus estadísticas aparecerán aquí
            </h1>
            <p className="mt-3 text-base text-ink-muted">
              Aún no hay datos. ¡Haz tu primera práctica!
            </p>
            <Link
              href="/simulador"
              className="tap-scale mt-7 inline-flex min-h-12 items-center justify-center rounded-full bg-accent px-6 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover"
            >
              Ir a practicar
            </Link>
          </section>
        </div>
      </main>
    );
  }

  const maxActividad = Math.max(...estadisticas.actividad.map((dia) => dia.total), 1);

  return (
    <main className="min-h-screen bg-canvas px-4 pb-16 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <header className="pb-8 pt-10 sm:pb-10 sm:pt-14">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-ink">
            Tu progreso
          </p>
          <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                Estadísticas
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted sm:text-base">
                Un resumen de tus respuestas guardadas y los temas que puedes
                reforzar.
              </p>
            </div>
            <Link
              href="/simulador"
              className="tap-scale inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-full border border-line bg-surface-muted px-4 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted sm:self-auto"
            >
              Nueva práctica
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </header>

        <section
          aria-label="Métricas generales"
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          <article className="card rounded-card p-5">
            <p className="text-sm font-medium text-ink-muted">Preguntas respondidas</p>
            <p className="mt-3 text-3xl font-bold tabular-nums text-ink">
              {estadisticas.total.toLocaleString('es-MX')}
            </p>
            <p className="mt-1 text-xs text-ink-subtle">Intentos guardados</p>
          </article>
          <article className="card rounded-card p-5">
            <p className="text-sm font-medium text-ink-muted">Acierto global</p>
            <p className="mt-3 text-3xl font-bold tabular-nums text-success">
              {estadisticas.precision}%
            </p>
            <p className="mt-1 text-xs text-ink-subtle">
              {estadisticas.correctas} de {estadisticas.total} respuestas correctas
            </p>
          </article>
          <article className="card rounded-card p-5">
            <p className="text-sm font-medium text-ink-muted">Racha actual</p>
            <p className="mt-3 text-3xl font-bold tabular-nums text-warning">
              {estadisticas.rachaDias}{' '}
              <span className="text-base font-semibold">días</span>
            </p>
            <p className="mt-1 text-xs text-ink-subtle">Días consecutivos con actividad</p>
          </article>
          <article className="card rounded-card p-5">
            <p className="text-sm font-medium text-ink-muted">Tiempo de estudio</p>
            <p className="mt-3 text-3xl font-bold text-ink">No registrado</p>
            <p className="mt-1 text-xs text-ink-subtle">
              El tiempo no se guarda con cada intento
            </p>
          </article>
        </section>

        <section className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,0.9fr)]">
          <article className="card min-w-0 rounded-card p-5 sm:p-7">
            <div className="mb-5">
              <p className="text-xs font-semibold uppercase tracking-[0.15em] text-danger">
                Prioridad de estudio
              </p>
              <h2 className="mt-2 text-xl font-bold text-ink sm:text-2xl">
                Puntos débiles por subárea
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Ordenadas de menor a mayor precisión en los últimos {DIAS_RECIENTES} días
                (hoy incluido). La flecha compara la precisión reciente con la histórica.
              </p>
            </div>
            <div className="-mx-5 overflow-x-auto sm:mx-0">
              <table className="w-full min-w-[640px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-line text-xs uppercase tracking-wide text-ink-subtle">
                    <th scope="col" className="px-5 py-3 font-semibold sm:px-2">Subárea</th>
                    <th scope="col" className="px-2 py-3 text-right font-semibold">Aciertos</th>
                    <th scope="col" className="px-2 py-3 text-right font-semibold">Fallos</th>
                    <th scope="col" className="px-2 py-3 text-right font-semibold">Intentos</th>
                    <th scope="col" className="px-2 py-3 text-right font-semibold">Histórica</th>
                    <th scope="col" className="px-2 py-3 text-right font-semibold">
                      Últimos {DIAS_RECIENTES} días
                    </th>
                    <th scope="col" className="px-5 py-3 text-right font-semibold sm:px-2">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {estadisticas.porSubarea.map((subarea) => {
                    const color =
                      subarea.precision === null
                        ? null
                        : obtenerColorPrecision(subarea.precision);
                    const esDebil =
                      subarea.precision !== null && subarea.precision <= 80;

                    return (
                      <tr key={subarea.id} className="transition-colors hover:bg-surface-muted">
                        <th scope="row" className="px-5 py-4 font-medium sm:px-2">
                          <span className="block text-sm text-ink">{subarea.nombre}</span>
                          <span className="mt-1 block text-xs text-ink-subtle">
                            {color?.etiqueta ?? 'Aún sin practicar'}
                          </span>
                        </th>
                        <td className="px-2 py-4 text-right text-sm tabular-nums text-success">
                          {subarea.aciertos}
                        </td>
                        <td className="px-2 py-4 text-right text-sm tabular-nums text-danger">
                          {subarea.fallos}
                        </td>
                        <td className="px-2 py-4 text-right text-sm tabular-nums text-ink-muted">
                          {subarea.total}
                        </td>
                        <td className={`px-2 py-4 text-right text-sm font-semibold tabular-nums ${color?.texto ?? 'text-ink-subtle'}`}>
                          {subarea.precision === null ? '—' : `${subarea.precision}%`}
                        </td>
                        <td className="px-2 py-4 text-right text-sm tabular-nums">
                          {subarea.precisionReciente === null || subarea.precision === null ? (
                            <span className="text-ink-subtle">—</span>
                          ) : (
                            <span className="inline-flex flex-col items-end">
                              <span className="inline-flex items-center gap-1.5">
                                <span
                                  className={`font-semibold ${obtenerColorPrecision(subarea.precisionReciente).texto}`}
                                >
                                  {subarea.precisionReciente}%
                                </span>
                                <Tendencia
                                  reciente={subarea.precisionReciente}
                                  historica={subarea.precision}
                                />
                              </span>
                              <span className="mt-0.5 text-xs font-normal text-ink-subtle">
                                {subarea.totalReciente}{' '}
                                {subarea.totalReciente === 1 ? 'intento' : 'intentos'}
                              </span>
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-right sm:px-2">
                          {esDebil ? (
                            <Link
                              href="/simulador"
                              onClick={() =>
                                guardarPracticaPendiente([subarea.id])
                              }
                              className="tap-scale inline-flex min-h-9 items-center justify-center whitespace-nowrap rounded-full border border-accent/20 bg-accent-soft px-3 text-xs font-semibold text-accent-ink transition-colors hover:bg-accent-soft"
                            >
                              Reforzar ahora
                            </Link>
                          ) : (
                            <span className="text-xs text-ink-subtle">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </article>

          <article className="card rounded-card p-5 sm:p-7">
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-accent-ink">
              Últimos 7 días
            </p>
            <h2 className="mt-2 text-xl font-bold text-ink">Actividad</h2>
            <p className="mt-1 text-sm text-ink-muted">
              Respuestas por día · zona horaria de Ciudad de México
            </p>
            <div
              className="mt-7 grid h-40 grid-cols-7 items-end gap-2"
              aria-label="Preguntas respondidas durante los últimos siete días"
            >
              {estadisticas.actividad.map((dia) => (
                <div
                  key={dia.clave}
                  className="flex h-full flex-col items-center justify-end gap-2"
                  title={`${dia.total} ${dia.total === 1 ? 'respuesta' : 'respuestas'}`}
                >
                  <span className="text-[11px] tabular-nums text-ink-muted">
                    {dia.total || ''}
                  </span>
                  <div className="flex h-28 w-full items-end rounded-lg bg-surface-muted p-1">
                    <div
                      className={`w-full rounded-md transition-[height] duration-200 ${
                        dia.total > 0
                          ? ' bg-accent '
                          : 'bg-surface-muted'
                      }`}
                      style={{
                        height:
                          dia.total > 0
                            ? `${Math.max(12, (dia.total / maxActividad) * 100)}%`
                            : '5%',
                      }}
                    />
                  </div>
                  <span className="text-[11px] capitalize text-ink-subtle">
                    {dia.etiqueta}
                  </span>
                </div>
              ))}
            </div>
          </article>
        </section>

        <section className="card mt-6 rounded-card p-5 sm:p-7">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.15em] text-danger">
                Para repasar
              </p>
              <h2 className="mt-2 text-xl font-bold text-ink sm:text-2xl">
                Preguntas con más fallos
              </h2>
            </div>
            <p className="text-xs text-ink-subtle">
              Se cuentan los fallos de cada intento, no solo el último resultado.
            </p>
          </div>

          {estadisticas.preguntasFalladas.length > 0 ? (
            <ol className="mt-5 divide-y divide-line">
              {estadisticas.preguntasFalladas.map((pregunta, indice) => (
                <li
                  key={pregunta.id}
                  className="flex gap-4 py-4 first:pt-0 last:pb-0"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-danger-soft text-sm font-bold tabular-nums text-danger">
                    {indice + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm leading-6 text-ink">
                      {pregunta.enunciado}
                    </p>
                    <p className="mt-1 text-xs text-ink-subtle">
                      {pregunta.total}{' '}
                      {pregunta.total === 1 ? 'intento' : 'intentos'} ·{' '}
                      <span className="font-semibold text-danger">
                        {pregunta.fallidas}{' '}
                        {pregunta.fallidas === 1 ? 'fallo' : 'fallos'}
                      </span>
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-5 rounded-card border border-success/10 bg-success-soft px-4 py-5 text-sm text-success">
              Aún no hay preguntas falladas. ¡Sigue así!
            </p>
          )}
        </section>
      </div>
    </main>
  );
}

/** Flecha que compara la precisión reciente con la histórica. */
function Tendencia({ reciente, historica }: { reciente: number; historica: number }) {
  const diferencia = reciente - historica;
  if (diferencia === 0) {
    return (
      <span className="w-3 text-ink-subtle" title="Igual que tu precisión histórica">
        <span aria-hidden="true">=</span>
        <span className="sr-only">igual que la histórica</span>
      </span>
    );
  }
  const sube = diferencia > 0;
  const descripcion = `${sube ? 'Sube' : 'Baja'} ${Math.abs(diferencia)} ${
    Math.abs(diferencia) === 1 ? 'punto' : 'puntos'
  } respecto a la histórica`;
  return (
    <span
      className={`w-3 font-semibold ${sube ? 'text-success' : 'text-danger'}`}
      title={descripcion}
    >
      <span aria-hidden="true">{sube ? '↑' : '↓'}</span>
      <span className="sr-only">{descripcion}</span>
    </span>
  );
}
