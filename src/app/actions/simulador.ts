'use server';

import { db } from '@/db';
import { preguntas, subareas, lecciones } from '@/db/schema';
import { inArray, and, eq, sql, getTableColumns } from 'drizzle-orm';

export async function obtenerPreguntasAleatorias(
  subareaIds: number[],
  cantidad: number
) {
  if (subareaIds.length === 0) {
    return { error: 'Selecciona al menos una subárea' };
  }

  const resultado = await db
    .select({
      ...getTableColumns(preguntas),
      subareaSlug: subareas.slug,
      leccionTitulo: lecciones.titulo,
    })
    .from(preguntas)
    .innerJoin(subareas, eq(preguntas.subareaId, subareas.id))
    .leftJoin(lecciones, eq(preguntas.leccionId, lecciones.id))
    .where(
      and(
        inArray(preguntas.subareaId, subareaIds),
        eq(preguntas.esBorrador, false)
      )
    )
    .orderBy(sql`random()`)
    .limit(cantidad);

  if (resultado.length === 0) {
    return {
      error: 'No hay preguntas aprobadas en las subáreas seleccionadas',
    };
  }

  return { preguntas: resultado.map(barajarOpciones) };
}

/** Baraja las tres opciones de una pregunta y ajusta la letra correcta. */
function barajarOpciones<
  P extends { opcionA: string; opcionB: string; opcionC: string; respuestaCorrecta: string },
>(p: P): P {
  const letras = ['A', 'B', 'C'];
  const textos = [p.opcionA, p.opcionB, p.opcionC];
  const indexOriginal = letras.indexOf(p.respuestaCorrecta);

  // Fisher-Yates shuffle sobre los índices
  const indices = [0, 1, 2];
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }

  return {
    ...p,
    opcionA: textos[indices[0]],
    opcionB: textos[indices[1]],
    opcionC: textos[indices[2]],
    respuestaCorrecta: letras[indices.indexOf(indexOriginal)],
  };
}

/**
 * Preguntas aprobadas con los ids indicados, en orden aleatorio (para
 * practicar un tema concreto del temario).
 */
export async function obtenerPreguntasPorIds(ids: number[]) {
  const validos = [
    ...new Set(ids.filter((id) => Number.isSafeInteger(id) && id > 0)),
  ].slice(0, 200);
  if (validos.length === 0) {
    return { error: 'Este tema todavía no tiene preguntas asignadas' };
  }

  const resultado = await db
    .select({
      ...getTableColumns(preguntas),
      subareaSlug: subareas.slug,
      leccionTitulo: lecciones.titulo,
    })
    .from(preguntas)
    .innerJoin(subareas, eq(preguntas.subareaId, subareas.id))
    .leftJoin(lecciones, eq(preguntas.leccionId, lecciones.id))
    .where(and(inArray(preguntas.id, validos), eq(preguntas.esBorrador, false)))
    .orderBy(sql`random()`);

  if (resultado.length === 0) {
    return { error: 'No encontramos preguntas aprobadas para este tema' };
  }
  return { preguntas: resultado.map(barajarOpciones) };
}

export async function obtenerSubareasAgrupadas() {
  const todas = await db.select().from(subareas);
  return todas;
}