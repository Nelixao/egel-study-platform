'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import PanelLeccion, { type SolicitudLeccion } from '@/components/leccion/PanelLeccion';
import { estiloDeSubarea } from '@/lib/area-estilo';
import {
  NOMBRE_MODO,
  calificacionDe,
  compararConAnterior,
  desglosePorSubarea,
  generarValoracion,
  guardarResultado,
  leerHistorial,
  nivelDe,
  porcentajeDe,
  type Comparacion,
  type ModoSesion,
  type PreguntaResultado,
  type ResultadoGuardado,
} from '@/lib/resultados';

const TONO_TEXTO = {
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
  neutral: 'text-ink-muted',
} as const;

const TONO_CAJA = {
  success: 'border-success/30 bg-success-soft',
  warning: 'border-warning/30 bg-warning-soft',
  danger: 'border-danger/30 bg-danger-soft',
  neutral: 'border-line bg-surface',
} as const;

const ICONO_TONO = { success: '✓', warning: '!', danger: '✗', neutral: '•' } as const;

function textoOpcion(pregunta: PreguntaResultado, letra: string | undefined) {
  if (letra === 'A') return pregunta.opcionA;
  if (letra === 'B') return pregunta.opcionB;
  if (letra === 'C') return pregunta.opcionC;
  return '';
}

/** Anillo de progreso con la calificación al centro. */
function AnilloCalificacion({
  porcentaje,
  calificacion,
  tono,
}: {
  porcentaje: number;
  calificacion: number;
  tono: 'success' | 'warning' | 'danger';
}) {
  const radio = 52;
  const circunferencia = 2 * Math.PI * radio;
  const desfase = circunferencia * (1 - porcentaje / 100);

  return (
    <div className="relative h-40 w-40 shrink-0">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={radio} fill="none" strokeWidth="10" className="anillo-pista" />
        <circle
          cx="60"
          cy="60"
          r={radio}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          className={`anillo-valor anillo-${tono}`}
          strokeDasharray={circunferencia}
          strokeDashoffset={desfase}
          style={
            {
              '--anillo-inicio': `${circunferencia}`,
              '--anillo-fin': `${desfase}`,
            } as React.CSSProperties
          }
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-bold tabular-nums tracking-tight text-ink">
          {calificacion.toFixed(1)}
        </span>
        <span className="text-xs font-medium text-ink-muted">de 10</span>
      </div>
    </div>
  );
}

function TextoComparacion({ comparacion }: { comparacion: Comparacion }) {
  const { diferencia, anterior, criterio } = comparacion;
  const puntos = Math.abs(diferencia);
  const unidad = puntos === 1 ? 'punto' : 'puntos';
  const [Icono, clase, texto] =
    diferencia > 0
      ? [ArrowUpRight, 'text-success', `Subiste ${puntos} ${unidad}`]
      : diferencia < 0
        ? [ArrowDownRight, 'text-danger', `Bajaste ${puntos} ${unidad}`]
        : [Minus, 'text-ink-muted', 'Mismo resultado'];

  return (
    <div className="flex items-start gap-3">
      <span
        className={`grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface-muted ${clase}`}
      >
        <Icono aria-hidden="true" className="h-5 w-5" />
      </span>
      <p className="text-sm text-ink-muted">
        <span className={`font-semibold ${clase}`}>{texto}</span> frente a tu intento
        anterior en {criterio}: {anterior.porcentaje}% →{' '}
        <span className="font-semibold text-ink">{anterior.porcentaje + diferencia}%</span>{' '}
        hoy.
      </p>
    </div>
  );
}

/**
 * Pantalla de resultados al terminar una sesión de práctica, simulacro o
 * repaso. Guarda el resultado en el historial (una sola vez por sesión).
 */
export default function PantallaResultados({
  sesionId,
  modo,
  preguntas,
  respuestas,
  onRepasarFalladas,
  onNuevaSesion,
  textoNuevaSesion = 'Nueva sesión',
  children,
}: {
  sesionId: string;
  modo: ModoSesion;
  preguntas: PreguntaResultado[];
  respuestas: Record<number, string>;
  onRepasarFalladas: (preguntas: PreguntaResultado[]) => void;
  onNuevaSesion: () => void;
  textoNuevaSesion?: string;
  /** Contenido extra al final (por ejemplo, la revisión detallada) */
  children?: ReactNode;
}) {
  const [panelLeccion, setPanelLeccion] = useState<SolicitudLeccion | null>(null);
  const [historial, setHistorial] = useState<ResultadoGuardado[] | null>(null);

  const total = preguntas.length;
  const correctas = preguntas.filter(
    (pregunta) => respuestas[pregunta.id] === pregunta.respuestaCorrecta
  ).length;
  const porcentaje = porcentajeDe(correctas, total);
  const calificacion = calificacionDe(correctas, total);
  const nivel = nivelDe(porcentaje);
  const desglose = useMemo(
    () => desglosePorSubarea(preguntas, respuestas),
    [preguntas, respuestas]
  );
  const falladas = preguntas.filter(
    (pregunta) => respuestas[pregunta.id] !== pregunta.respuestaCorrecta
  );

  // Guarda el resultado y lee el historial (en el cliente, tras montar).
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const previo = leerHistorial();
      if (!previo.some((item) => item.id === sesionId) && total > 0) {
        guardarResultado({
          id: sesionId,
          fecha: new Date().toISOString(),
          modo,
          subareas: [...new Set(preguntas.map((pregunta) => pregunta.subareaSlug))].sort(),
          correctas,
          total,
          porcentaje,
        });
      }
      setHistorial(leerHistorial());
    });
    return () => window.cancelAnimationFrame(frame);
  }, [sesionId, modo, preguntas, correctas, total, porcentaje]);

  const actual = historial?.find((item) => item.id === sesionId) ?? null;
  const comparacion =
    historial && actual
      ? compararConAnterior(
          historial,
          actual,
          desglose.length === 1 ? desglose[0].nombre : undefined
        )
      : null;
  const mensajes = generarValoracion({ porcentaje, desglose, comparacion });

  return (
    <div className="space-y-5">
      {/* Calificación */}
      <section className="card resultado-entrada p-6 sm:p-8" aria-labelledby="resultado-titulo">
        <p className="eyebrow">Resultado · {NOMBRE_MODO[modo]}</p>
        <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:gap-8">
          <AnilloCalificacion
            porcentaje={porcentaje}
            calificacion={calificacion}
            tono={nivel.tono}
          />
          <div className="text-center sm:text-left">
            <h2 id="resultado-titulo" className="text-2xl font-semibold tracking-tight text-ink">
              {correctas} de {total} correctas
              <span className="text-ink-muted"> · {porcentaje}%</span>
            </h2>
            <p className="mt-3 text-sm text-ink-muted">Nivel estimado</p>
            <p className={`text-xl font-semibold ${TONO_TEXTO[nivel.tono]}`}>
              <span aria-hidden="true" className="mr-1.5">
                {ICONO_TONO[nivel.tono]}
              </span>
              {nivel.nombre}
            </p>
            <p className="mt-2 max-w-sm text-xs text-ink-muted">
              Estimación de referencia; el Ceneval no publica los porcentajes exactos.
            </p>
          </div>
        </div>

        <div className="mt-6 border-t border-line pt-5">
          {historial === null ? (
            <p className="text-sm text-ink-muted">Buscando tu intento anterior…</p>
          ) : comparacion ? (
            <TextoComparacion comparacion={comparacion} />
          ) : (
            <p className="text-sm text-ink-muted">
              Es tu primer intento registrado
              {desglose.length === 1 ? ` en ${desglose[0].nombre}` : ` en ${NOMBRE_MODO[modo]}`}.
              La próxima vez verás aquí si subiste o bajaste.
            </p>
          )}
        </div>
      </section>

      {/* Valoración */}
      <section aria-labelledby="valoracion-titulo" className="space-y-2">
        <h2 id="valoracion-titulo" className="px-1 text-lg font-semibold text-ink">
          Valoración
        </h2>
        {mensajes.map((mensaje) => (
          <p
            key={mensaje.texto}
            className={`flex gap-3 rounded-card border p-4 text-sm leading-relaxed text-ink ${TONO_CAJA[mensaje.tono]}`}
          >
            <span aria-hidden="true" className={`font-bold ${TONO_TEXTO[mensaje.tono]}`}>
              {ICONO_TONO[mensaje.tono]}
            </span>
            <span>{mensaje.texto}</span>
          </p>
        ))}
      </section>

      {/* Desglose por subárea */}
      <section className="card p-5 sm:p-6" aria-labelledby="desglose-titulo">
        <h2 id="desglose-titulo" className="text-lg font-semibold text-ink">
          Por subárea
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          De la más débil a la más fuerte. El peso es el número de reactivos de la
          subárea en el examen.
        </p>
        <ul className="mt-5 space-y-4">
          {desglose.map((fila) => {
            const estilo = estiloDeSubarea(fila.slug);
            return (
              <li key={fila.slug}>
                <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                  <span className="flex items-center gap-2 font-medium text-ink">
                    <span
                      aria-hidden="true"
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${estilo.fondo}`}
                    />
                    {fila.nombre}
                  </span>
                  <span className="text-sm tabular-nums text-ink-muted">
                    {fila.correctas}/{fila.total} ·{' '}
                    <span className="font-semibold text-ink">{fila.porcentaje}%</span>
                    {fila.peso !== null && <> · peso {fila.peso}</>}
                  </span>
                </div>
                <div
                  className="progress-track"
                  role="progressbar"
                  aria-label={`Aciertos en ${fila.nombre}`}
                  aria-valuenow={fila.porcentaje}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className={`progress-fill ${estilo.fondo}`}
                    style={{ width: `${fila.porcentaje}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Preguntas falladas */}
      <section className="space-y-3" aria-labelledby="falladas-titulo">
        <h2 id="falladas-titulo" className="px-1 text-lg font-semibold text-ink">
          Preguntas falladas{' '}
          <span className="font-normal text-ink-muted">({falladas.length})</span>
        </h2>
        {falladas.length === 0 ? (
          <p className="card p-5 text-sm text-ink-muted">
            <span aria-hidden="true" className="mr-1.5 font-bold text-success">✓</span>
            No fallaste ninguna. ¡Excelente!
          </p>
        ) : (
          <ul className="space-y-3">
            {falladas.map((pregunta) => {
              const mia = respuestas[pregunta.id];
              return (
                <li key={pregunta.id} className="card border-l-4 border-l-danger p-4 sm:p-5">
                  <p className="line-clamp-2 font-medium leading-snug text-ink">
                    {pregunta.enunciado}
                  </p>
                  <dl className="mt-3 space-y-1 text-sm">
                    <div className="flex gap-2">
                      <dt className="shrink-0 text-ink-muted">
                        <span aria-hidden="true" className="mr-1 font-bold text-danger">✗</span>
                        Tu respuesta:
                      </dt>
                      <dd className="min-w-0 text-ink">
                        {mia ? (
                          <>
                            <span className="font-semibold">{mia}.</span>{' '}
                            {textoOpcion(pregunta, mia)}
                          </>
                        ) : (
                          <span className="italic text-ink-muted">Sin responder</span>
                        )}
                      </dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="shrink-0 text-ink-muted">
                        <span aria-hidden="true" className="mr-1 font-bold text-success">✓</span>
                        Correcta:
                      </dt>
                      <dd className="min-w-0 text-ink">
                        <span className="font-semibold">{pregunta.respuestaCorrecta}.</span>{' '}
                        {textoOpcion(pregunta, pregunta.respuestaCorrecta)}
                      </dd>
                    </div>
                  </dl>
                  <button
                    type="button"
                    onClick={() =>
                      setPanelLeccion({
                        leccionId: pregunta.leccionId,
                        subareaSlug: pregunta.subareaSlug,
                        texto: pregunta.enunciado,
                      })
                    }
                    className="btn btn-secondary mt-4 min-h-10 text-sm"
                  >
                    <span aria-hidden="true">📖</span>
                    Ver en la lección
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Acciones */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={() => onRepasarFalladas(falladas)}
          disabled={falladas.length === 0}
          className="btn btn-primary min-h-12 flex-1"
        >
          Repasar solo las falladas
          {falladas.length > 0 && <span className="tabular-nums">({falladas.length})</span>}
        </button>
        <button
          type="button"
          onClick={onNuevaSesion}
          className="btn btn-secondary min-h-12 flex-1"
        >
          {textoNuevaSesion}
        </button>
      </div>

      {children}

      {panelLeccion && (
        <PanelLeccion solicitud={panelLeccion} onClose={() => setPanelLeccion(null)} />
      )}
    </div>
  );
}
