'use server';

import { and, eq, inArray } from 'drizzle-orm';
import { db } from '@/db';
import { preguntas, subareas } from '@/db/schema';

export type FalloRepaso = {
  id: number;
  subareaSlug: string;
  enunciado: string;
  respuestaCorrecta: string;
  explicacion: string | null;
};

/** Enunciado, respuesta correcta y explicación de preguntas aprobadas (solo lectura). */
export async function obtenerFallosRepaso(ids: number[]): Promise<FalloRepaso[]> {
  const validos = [...new Set(ids.filter((id) => Number.isSafeInteger(id) && id > 0))].slice(0, 400);
  if (validos.length === 0) return [];

  const filas = await db
    .select({
      id: preguntas.id,
      subareaSlug: subareas.slug,
      enunciado: preguntas.enunciado,
      opcionA: preguntas.opcionA,
      opcionB: preguntas.opcionB,
      opcionC: preguntas.opcionC,
      respuesta: preguntas.respuestaCorrecta,
      explicacion: preguntas.explicacion,
    })
    .from(preguntas)
    .innerJoin(subareas, eq(preguntas.subareaId, subareas.id))
    .where(and(inArray(preguntas.id, validos), eq(preguntas.esBorrador, false)));

  return filas.map((fila) => ({
    id: fila.id,
    subareaSlug: fila.subareaSlug,
    enunciado: fila.enunciado,
    respuestaCorrecta:
      fila.respuesta === 'A' ? fila.opcionA : fila.respuesta === 'B' ? fila.opcionB : fila.opcionC,
    explicacion: fila.explicacion,
  }));
}
