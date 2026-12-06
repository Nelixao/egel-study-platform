'use server';

import { asc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { lecciones, subareas } from '@/db/schema';
import { puntuarLeccion } from '@/components/leccion/secciones';

export type LeccionPanel = {
  id: number;
  titulo: string;
  contenido: string;
  subareaSlug: string;
  subareaNombre: string;
  /** true si no venía ligada a la pregunta y se eligió por palabras clave */
  sugerida: boolean;
};

const columnas = {
  id: lecciones.id,
  titulo: lecciones.titulo,
  contenido: lecciones.contenido,
  subareaSlug: subareas.slug,
  subareaNombre: subareas.nombre,
};

/**
 * Lección para el panel lateral del simulador y las flashcards. Si la
 * pregunta no tiene lección asignada, sugiere la lección de su subárea que
 * más palabras clave comparte con el enunciado.
 */
export async function obtenerLeccionPanel({
  leccionId,
  subareaSlug,
  texto,
}: {
  leccionId?: number | null;
  subareaSlug?: string | null;
  texto?: string;
}): Promise<LeccionPanel | null> {
  if (leccionId) {
    if (!Number.isSafeInteger(leccionId) || leccionId < 1) return null;
    const [leccion] = await db
      .select(columnas)
      .from(lecciones)
      .innerJoin(subareas, eq(lecciones.subareaId, subareas.id))
      .where(eq(lecciones.id, leccionId))
      .limit(1);
    return leccion ? { ...leccion, sugerida: false } : null;
  }

  if (!subareaSlug || typeof subareaSlug !== 'string') return null;
  const candidatas = await db
    .select(columnas)
    .from(lecciones)
    .innerJoin(subareas, eq(lecciones.subareaId, subareas.id))
    .where(eq(subareas.slug, subareaSlug))
    .orderBy(asc(lecciones.orden), asc(lecciones.id));
  if (candidatas.length === 0) return null;

  const consulta = String(texto ?? '').slice(0, 2000);
  let mejor = candidatas[0];
  let mejorPuntaje = -1;
  for (const leccion of candidatas) {
    const puntaje = puntuarLeccion(leccion.titulo, leccion.contenido, consulta);
    if (puntaje > mejorPuntaje) {
      mejor = leccion;
      mejorPuntaje = puntaje;
    }
  }
  return { ...mejor, sugerida: true };
}
