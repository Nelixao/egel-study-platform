'use client';

import { useState } from 'react';
import { guardarIntento } from '@/lib/progreso';
import { registrarRespuestaSR } from '@/lib/repaso-espaciado';
import EstudioErrorModal, {
  type EstudioErrorLeccion,
  type EstudioErrorPregunta,
} from '@/components/EstudioErrorModal';
import PistaBoton from '@/components/PistaBoton';
import OpcionRespuesta, { type EstadoOpcion } from '@/components/OpcionRespuesta';
import { Retroalimentacion } from '@/components/Retroalimentacion';
import PanelLeccion, { type SolicitudLeccion } from '@/components/leccion/PanelLeccion';

type Pregunta = EstudioErrorPregunta & {
  id: number;
  dificultad: string | null;
  pista?: string | null;
  leccionId?: number | null;
  leccionTitulo?: string | null;
  subareaSlug?: string;
};

export default function Flashcards({
  preguntas,
  subareaSlug,
  onRespuesta,
  onComplete,
  onCompleteLabel,
}: {
  preguntas: Pregunta[];
  subareaSlug?: string;
  onRespuesta?: (preguntaId: number, correcta: boolean, letra: string) => void;
  onComplete?: () => void;
  onCompleteLabel?: string;
}) {
  const [indice, setIndice] = useState(0);
  const [opcionSel, setOpcionSel] = useState<string | null>(null);
  const [preguntasRespondidas, setPreguntasRespondidas] = useState<Set<number>>(
    () => new Set()
  );
  const [estudioError, setEstudioError] = useState<{
    pregunta: EstudioErrorPregunta;
    leccion: EstudioErrorLeccion;
  } | null>(null);
  const [panelLeccion, setPanelLeccion] = useState<SolicitudLeccion | null>(null);

  const p = preguntas[indice];
  const total = preguntas.length;
  const respondida = opcionSel !== null;
  const esCorrecta = opcionSel === p.respuestaCorrecta;
  const porcentajeRespondido =
    total > 0 ? (preguntasRespondidas.size / total) * 100 : 0;

  const dificultad = p.dificultad || 'media';
  const claseDificultad =
    ESTILO_DIFICULTAD[dificultad] ?? ESTILO_DIFICULTAD.media;
  const slugActual = p.subareaSlug ?? subareaSlug;

  function estadoDe(letra: string): EstadoOpcion {
    if (!respondida) return 'normal';
    if (letra === p.respuestaCorrecta) return 'correcta';
    if (letra === opcionSel) return 'incorrecta';
    return 'atenuada';
  }

  function siguiente() {
    if (indice < total - 1) {
      setIndice(indice + 1);
      setOpcionSel(null);
    }
  }

  function anterior() {
    if (indice > 0) {
      setIndice(indice - 1);
      setOpcionSel(null);
    }
  }

  function reiniciar() {
    setIndice(0);
    setOpcionSel(null);
    setPreguntasRespondidas(new Set());
  }

  function elegir(letra: string) {
    if (respondida) return;
    setOpcionSel(letra);
    setPreguntasRespondidas((actuales) => {
      const actualizadas = new Set(actuales);
      actualizadas.add(p.id);
      return actualizadas;
    });
    const correcta = letra === p.respuestaCorrecta;
    const slug = p.subareaSlug ?? subareaSlug;
    if (slug) {
      guardarIntento({
        subareaSlug: slug,
        preguntaId: p.id,
        correcta,
        fecha: new Date().toISOString(),
      });
    }
    registrarRespuestaSR(p.id, correcta);
    onRespuesta?.(p.id, correcta, letra);
  }

  return (
    <div className="space-y-5">
      {/* Progreso */}
      <div className="card p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm tabular-nums text-ink-muted">
              {preguntasRespondidas.size} / {total} respondidas
            </span>
            <span className="text-xs text-ink-subtle">
              Pregunta {String(indice + 1).padStart(2, '0')}
            </span>
            <span
              className={`rounded-md px-2.5 py-1 text-xs font-semibold capitalize ${claseDificultad}`}
            >
              {dificultad}
            </span>
          </div>
          <span className="text-xs font-semibold tabular-nums text-ink-muted">
            {Math.round(porcentajeRespondido)}%
          </span>
        </div>

        <div
          className="progress-track h-1.5"
          role="progressbar"
          aria-label="Preguntas respondidas en esta sesión"
          aria-valuenow={preguntasRespondidas.size}
          aria-valuemin={0}
          aria-valuemax={total}
        >
          <div
            className="progress-fill"
            style={{ width: `${porcentajeRespondido}%` }}
          />
        </div>
      </div>

      {/* Tarjeta */}
      <div className="card p-5 sm:p-6 md:p-8">
        <p className="mb-6 text-lg font-medium leading-relaxed text-ink">
          {p.enunciado}
        </p>

        <PistaBoton key={p.id} pista={p.pista} />

        <div className="space-y-3">
          {[
            { letra: 'A', texto: p.opcionA },
            { letra: 'B', texto: p.opcionB },
            { letra: 'C', texto: p.opcionC },
          ].map((op) => (
            <OpcionRespuesta
              key={op.letra}
              letra={op.letra}
              texto={op.texto}
              estado={estadoDe(op.letra)}
              disabled={respondida}
              onClick={() => elegir(op.letra)}
              className={opcionSel === op.letra ? 'answer-pulse' : ''}
            />
          ))}
        </div>

        {respondida && (
          <Retroalimentacion
            correcta={esCorrecta}
            respuestaCorrecta={p.respuestaCorrecta}
            explicacion={p.explicacion}
            onVerLeccion={
              p.leccionId || slugActual
                ? () =>
                    setPanelLeccion({
                      leccionId: p.leccionId ?? null,
                      subareaSlug: slugActual ?? null,
                      texto: p.enunciado,
                    })
                : undefined
            }
            onAnotar={() =>
              setEstudioError({
                pregunta: p,
                leccion:
                  p.leccionId && p.leccionTitulo && slugActual
                    ? { id: p.leccionId, titulo: p.leccionTitulo, slug: slugActual }
                    : null,
              })
            }
          />
        )}
      </div>

      {/* Controles */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={anterior}
          disabled={indice === 0}
          className="btn btn-secondary min-h-12"
        >
          ← Anterior
        </button>

        <button type="button" onClick={reiniciar} className="btn btn-ghost min-h-12">
          Reiniciar
        </button>

        {indice === total - 1 ? (
          <button
            type="button"
            onClick={onComplete ?? reiniciar}
            className="btn btn-primary min-h-12 px-6"
          >
            {onCompleteLabel ?? (onComplete ? 'Continuar' : 'Volver al inicio')}
          </button>
        ) : (
          <button
            type="button"
            onClick={siguiente}
            className="btn btn-primary min-h-12 px-6"
          >
            Siguiente →
          </button>
        )}
      </div>

      {/* Navegación rápida por puntos */}
      <div className="flex flex-wrap justify-center gap-1.5 pt-2">
        {preguntas.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => {
              setIndice(i);
              setOpcionSel(null);
            }}
            className="group flex min-h-[48px] min-w-[48px] items-center justify-center"
            aria-label={`Ir a pregunta ${i + 1}`}
            aria-current={i === indice ? 'step' : undefined}
          >
            <span
              className={`h-2 rounded-full transition-all ${
                i === indice
                  ? 'w-6 bg-accent'
                  : 'w-2 bg-line-strong group-hover:bg-ink-subtle'
              }`}
            />
          </button>
        ))}
      </div>
      {estudioError && (
        <EstudioErrorModal
          isOpen
          pregunta={estudioError.pregunta}
          leccion={estudioError.leccion}
          onClose={() => setEstudioError(null)}
        />
      )}
      {panelLeccion && (
        <PanelLeccion solicitud={panelLeccion} onClose={() => setPanelLeccion(null)} />
      )}
    </div>
  );
}

const ESTILO_DIFICULTAD: Record<string, string> = {
  facil: 'bg-success-soft text-success',
  media: 'bg-warning-soft text-warning',
  dificil: 'bg-danger-soft text-danger',
};
