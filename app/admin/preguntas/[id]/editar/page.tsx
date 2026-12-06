export const dynamic = 'force-dynamic';

import Link from 'next/link';
import { notFound } from 'next/navigation';
import { asc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { areas, preguntas, subareas, lecciones } from '@/db/schema';
import PreguntaForm from '../../PreguntaForm';

type Props = {
  params: Promise<{ id: string }>;
};

export default async function EditarPreguntaPage({ params }: Props) {
  const { id } = await params;
  const preguntaId = Number(id);

  if (!Number.isInteger(preguntaId) || preguntaId < 1) notFound();

  const [pregunta] = await db
    .select()
    .from(preguntas)
    .where(eq(preguntas.id, preguntaId))
    .limit(1);

  if (!pregunta) notFound();

  const todasSubareas = await db
    .select({
      id: subareas.id,
      nombre: subareas.nombre,
      areaNombre: areas.nombre,
    })
    .from(subareas)
    .leftJoin(areas, eq(subareas.areaId, areas.id))
    .orderBy(asc(areas.orden), asc(subareas.id));

  const todasLecciones = await db
    .select({
      id: lecciones.id,
      subareaId: lecciones.subareaId,
      titulo: lecciones.titulo,
    })
    .from(lecciones)
    .orderBy(asc(lecciones.orden), asc(lecciones.id));

  return (
    <main className="bg-canvas min-h-screen animate-slide-up">
      <header className="border-b border-line bg-surface sticky top-16 z-40">
        <div className="mx-auto max-w-3xl px-5 py-5">
          <Link
            href="/admin/preguntas"
            className="mb-3 inline-flex min-h-12 items-center text-sm font-medium text-accent-ink transition-colors hover:text-accent-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            Volver a preguntas
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Editar pregunta
          </h1>
          <p className="mt-1 line-clamp-2 text-sm text-ink-muted">
            {pregunta.enunciado}
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-3xl space-y-5 px-5 py-6">
        <PreguntaForm
          pregunta={pregunta}
          subareas={todasSubareas}
          lecciones={todasLecciones}
        />
      </div>
    </main>
  );
}
