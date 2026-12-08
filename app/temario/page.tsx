export const dynamic = 'force-dynamic';

import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { preguntas, subareas } from '@/db/schema';
import { todasLasSubareas } from '@/lib/temario';
import { temaDePregunta } from '@/lib/temario-asignacion';
import TemarioInteractivo, { type PreguntasPorTema } from './TemarioInteractivo';

/**
 * Asigna cada pregunta aprobada al tema de su subárea con el que más
 * coincide. Devuelve, por tema, los ids de sus preguntas y la subárea de BD
 * de donde vienen (para abrir la lección correcta).
 */
async function asignarPreguntasATemas(): Promise<PreguntasPorTema> {
  const filas = await db
    .select({
      id: preguntas.id,
      enunciado: preguntas.enunciado,
      explicacion: preguntas.explicacion,
      subareaSlug: subareas.slug,
    })
    .from(preguntas)
    .innerJoin(subareas, eq(preguntas.subareaId, subareas.id))
    .where(eq(preguntas.esBorrador, false));

  const subareaPorSlug = new Map(
    todasLasSubareas().flatMap((subarea) => subarea.slugs.map((slug) => [slug, subarea] as const))
  );
  const resultado: PreguntasPorTema = {};
  for (const fila of filas) {
    const subarea = subareaPorSlug.get(fila.subareaSlug);
    if (!subarea) continue;
    const temaId = temaDePregunta(subarea.temas, `${fila.enunciado} ${fila.explicacion ?? ''}`);
    if (!temaId) continue;
    const entrada = (resultado[temaId] ??= { ids: [], slugs: {} });
    entrada.ids.push(fila.id);
    entrada.slugs[fila.subareaSlug] = (entrada.slugs[fila.subareaSlug] ?? 0) + 1;
  }
  return resultado;
}

export const metadata = {
  title: 'Temario — EGEL ICOMPU',
  description:
    'Temario completo del EGEL Plus ICOMPU con seguimiento de progreso por subárea y tema.',
};

export default async function TemarioPage() {
  const preguntasPorTema = await asignarPreguntasATemas();

  return (
    <main className="bg-canvas min-h-screen">
      <section className="border-b border-line">
        <div className="mx-auto max-w-4xl px-5 py-9 md:py-12">
          <p className="text-xs font-semibold text-accent-ink uppercase tracking-[0.15em]">
            Temario
          </p>
          <h1 className="text-3xl md:text-4xl font-semibold text-ink tracking-tight mt-2 leading-tight">
            EGEL Plus ICOMPU
          </h1>
          <p className="text-ink-muted mt-3 max-w-2xl leading-relaxed">
            Estructura del examen con seguimiento automático de tu precisión al
            responder preguntas en cada subárea.
          </p>

          <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
            <div>
              <p className="text-lg font-semibold text-ink tracking-tight">
                200
              </p>
              <p className="text-xs text-ink-subtle mt-0.5 font-medium">
                Reactivos
              </p>
            </div>
            <div>
              <p className="text-lg font-semibold text-ink tracking-tight">
                12
              </p>
              <p className="text-xs text-ink-subtle mt-0.5 font-medium">
                Subáreas
              </p>
            </div>
            <div>
              <p className="text-lg font-semibold text-ink tracking-tight">
                8h
              </p>
              <p className="text-xs text-ink-subtle mt-0.5 font-medium">
                Duración
              </p>
            </div>
            <div>
              <p className="text-lg font-semibold text-ink tracking-tight">
                9 dic
              </p>
              <p className="text-xs text-ink-subtle mt-0.5 font-medium">
                Examen 2026
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-5 py-8 sm:py-10">
        <TemarioInteractivo preguntasPorTema={preguntasPorTema} />
      </div>
    </main>
  );
}