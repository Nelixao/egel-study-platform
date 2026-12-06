'use server';

import { and, eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { preguntas, subareas } from '@/db/schema';

export type ParConcepto = {
  /** id de la pregunta de la que sale el par (para registrar progreso). */
  id: number;
  /** Término corto: la respuesta correcta de la pregunta. */
  concepto: string;
  /** Definición o descripción: el enunciado de la pregunta. */
  descripcion: string;
};

const PARES_POR_RONDA = 5;

/**
 * Arma pares concepto ↔ descripción a partir de reactivos aprobados:
 * el concepto es la respuesta correcta y la descripción es el enunciado.
 */
export async function obtenerParesParaJuego(
  slug: string
): Promise<{ pares: ParConcepto[] } | { error: string }> {
  const [subarea] = await db
    .select({ id: subareas.id })
    .from(subareas)
    .where(eq(subareas.slug, slug))
    .limit(1);

  if (!subarea) return { error: 'No encontramos esta subárea.' };

  const reactivos = await db
    .select({
      id: preguntas.id,
      enunciado: preguntas.enunciado,
      opcionA: preguntas.opcionA,
      opcionB: preguntas.opcionB,
      opcionC: preguntas.opcionC,
      respuestaCorrecta: preguntas.respuestaCorrecta,
    })
    .from(preguntas)
    .where(
      and(
        eq(preguntas.subareaId, subarea.id),
        eq(preguntas.esBorrador, false)
      )
    )
    .orderBy(sql`random()`)
    .limit(PARES_POR_RONDA * 4);

  // Evita conceptos repetidos (dos preguntas con la misma respuesta harían
  // el emparejamiento ambiguo) y prefiere conceptos cortos, que se leen mejor.
  const vistos = new Set<string>();
  const pares: ParConcepto[] = [];

  for (const p of reactivos) {
    const concepto = (
      p.respuestaCorrecta === 'A'
        ? p.opcionA
        : p.respuestaCorrecta === 'B'
          ? p.opcionB
          : p.opcionC
    ).trim();
    const clave = concepto.toLocaleLowerCase();
    if (!concepto || vistos.has(clave) || concepto.length > 140) continue;
    vistos.add(clave);
    pares.push({ id: p.id, concepto, descripcion: p.enunciado.trim() });
    if (pares.length === PARES_POR_RONDA) break;
  }

  if (pares.length < 3) {
    return {
      error:
        'Esta subárea todavía no tiene suficientes reactivos aprobados para emparejar (mínimo 3).',
    };
  }

  return { pares };
}
