'use client';

import { useEffect, useState } from 'react';
import { obtenerIntentos } from '@/lib/progreso';
import { obtenerFallosRepaso, type FalloRepaso } from '@/app/actions/repaso-final';
import { TextoConNegritas } from './TextoConNegritas';

const POR_SUBAREA = 5;
/** Candidatas por subárea: algunas pueden haber pasado a borrador. */
const CANDIDATAS = 15;

type Fallo = FalloRepaso & { veces: number };

// Una sola carga para todas las tarjetas de la página.
let carga: Promise<Map<string, Fallo[]>> | null = null;

function cargarFallos(): Promise<Map<string, Fallo[]>> {
  if (carga) return carga;
  const porSubarea = new Map<string, Map<number, number>>();
  for (const intento of obtenerIntentos()) {
    if (intento.correcta || intento.preguntaId === undefined) continue;
    const conteo = porSubarea.get(intento.subareaSlug) ?? new Map<number, number>();
    conteo.set(intento.preguntaId, (conteo.get(intento.preguntaId) ?? 0) + 1);
    porSubarea.set(intento.subareaSlug, conteo);
  }
  const veces = new Map<number, number>();
  const ids: number[] = [];
  for (const conteo of porSubarea.values()) {
    const top = [...conteo].sort((a, b) => b[1] - a[1]).slice(0, CANDIDATAS);
    for (const [id, n] of top) {
      veces.set(id, n);
      ids.push(id);
    }
  }

  carga = obtenerFallosRepaso(ids)
    .then((preguntas) => {
      const resultado = new Map<string, Fallo[]>();
      for (const pregunta of preguntas) {
        const lista = resultado.get(pregunta.subareaSlug) ?? [];
        lista.push({ ...pregunta, veces: veces.get(pregunta.id) ?? 0 });
        resultado.set(pregunta.subareaSlug, lista);
      }
      for (const lista of resultado.values()) lista.sort((a, b) => b.veces - a.veces);
      return resultado;
    })
    .catch(() => {
      carga = null;
      return new Map<string, Fallo[]>();
    });
  return carga;
}

export default function FallosFrecuentes({ slug }: { slug: string }) {
  const [fallos, setFallos] = useState<Fallo[] | null>(null);

  useEffect(() => {
    let activo = true;
    cargarFallos().then((mapa) => {
      if (activo) setFallos((mapa.get(slug) ?? []).slice(0, POR_SUBAREA));
    });
    return () => {
      activo = false;
    };
  }, [slug]);

  if (fallos === null) {
    return <p className="text-sm text-ink-subtle">Cargando…</p>;
  }
  if (fallos.length === 0) {
    return <p className="text-sm text-ink-subtle">Aún no tienes fallos registrados en esta subárea.</p>;
  }

  return (
    <ol className="space-y-4">
      {fallos.map((fallo) => (
        <li key={fallo.id} className="rounded-card border border-line bg-surface-muted/40 p-4">
          <p className="text-[15px] leading-relaxed text-ink">{fallo.enunciado}</p>
          <p className="mt-3 rounded-card bg-success-soft px-3 py-2 text-[15px] font-semibold leading-relaxed text-success">
            <span className="sr-only">Respuesta correcta: </span>
            ✓ {fallo.respuestaCorrecta}
          </p>
          {fallo.explicacion && (
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              <TextoConNegritas texto={fallo.explicacion} />
            </p>
          )}
          <p className="mt-2 text-xs text-ink-subtle">
            Fallada {fallo.veces} {fallo.veces === 1 ? 'vez' : 'veces'}
          </p>
        </li>
      ))}
    </ol>
  );
}
