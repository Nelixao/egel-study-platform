import Link from 'next/link';
import { notFound } from 'next/navigation';
import { asc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { areas, lecciones, subareas } from '@/db/schema';
import VideoEmbed from '@/components/VideoEmbed';
import LeccionesIndice from './LeccionesIndice';
import PracticarSubareaLink from './PracticarSubareaLink';
import { estiloDeArea } from '@/lib/area-estilo';

type Props = {
  params: Promise<{ slug: string }>;
};

export default async function SubareaPage({ params }: Props) {
  const { slug } = await params;
  const [subarea] = await db
    .select()
    .from(subareas)
    .where(eq(subareas.slug, slug))
    .limit(1);

  if (!subarea) notFound();

  const [area] = subarea.areaId
    ? await db
        .select()
        .from(areas)
        .where(eq(areas.id, subarea.areaId))
        .limit(1)
    : [null];

  const leccionesDeSubarea = await db
    .select({
      id: lecciones.id,
      titulo: lecciones.titulo,
    })
    .from(lecciones)
    .where(eq(lecciones.subareaId, subarea.id))
    .orderBy(asc(lecciones.orden), asc(lecciones.id));

  const estilo = estiloDeArea(area?.slug);

  return (
    <main className="min-h-screen bg-canvas">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto max-w-3xl px-4 pb-10 pt-8 sm:px-6">
          <Link
            href={area ? `/area/${area.slug}` : '/'}
            className="btn btn-ghost -ml-3 mb-6 min-h-11 px-3 text-sm font-medium"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 19l-7-7 7-7"
              />
            </svg>
            {area?.nombre || 'Inicio'}
          </Link>

          {area?.nombre && (
            <p className={`eyebrow ${estilo.texto}`}>{area.nombre}</p>
          )}
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            {subarea.nombre}
          </h1>
          {subarea.descripcion && (
            <p className="mt-3 max-w-2xl leading-relaxed text-ink-muted">
              {subarea.descripcion}
            </p>
          )}
          {subarea.temas && (
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink-muted">
              {subarea.temas}
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${estilo.fondoSuave} ${estilo.texto}`}
            >
              {leccionesDeSubarea.length}{' '}
              {leccionesDeSubarea.length === 1 ? 'lección' : 'lecciones'}
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
        {subarea.videoUrl && (
          <section>
            <VideoEmbed
              url={subarea.videoUrl}
              titulo={`Video: ${subarea.nombre}`}
            />
          </section>
        )}

        {leccionesDeSubarea.length > 0 ? (
          <LeccionesIndice slug={subarea.slug} lecciones={leccionesDeSubarea} />
        ) : (
          <section className="card p-8 text-center sm:p-10">
            <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-surface-muted text-ink-muted">
              <svg
                className="h-7 w-7"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.7}
                  d="M12 6v12m6-6H6"
                />
              </svg>
            </div>
            <h2 className="text-lg font-semibold text-ink">
              Aún no hay lecciones
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              Cuando estén disponibles, aparecerán aquí para que puedas avanzar
              a tu ritmo.
            </p>
          </section>
        )}

        <section className="card p-6 sm:p-8">
          <p className="eyebrow">Repaso activo</p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink">
            Pon a prueba lo aprendido
          </h2>
          <p className="mb-6 mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
            Practica las preguntas relacionadas con esta subárea.
          </p>
          <PracticarSubareaLink subareaId={subarea.id} />
        </section>
      </div>
    </main>
  );
}
