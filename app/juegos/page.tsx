import Link from 'next/link';
import { and, asc, count, eq } from 'drizzle-orm';
import { db } from '@/db';
import { areas, preguntas, secciones, subareas } from '@/db/schema';
import { estiloDeArea } from '@/lib/area-estilo';

export default async function JuegosPage() {
  const subareasConPreguntas = await db
    .select({
      id: subareas.id,
      slug: subareas.slug,
      nombre: subareas.nombre,
      areaId: areas.id,
      areaNombre: areas.nombre,
      areaSlug: areas.slug,
      seccionNombre: secciones.nombre,
      preguntas: count(preguntas.id),
    })
    .from(subareas)
    .innerJoin(areas, eq(subareas.areaId, areas.id))
    .innerJoin(secciones, eq(areas.seccionId, secciones.id))
    .leftJoin(
      preguntas,
      and(
        eq(preguntas.subareaId, subareas.id),
        eq(preguntas.esBorrador, false)
      )
    )
    .groupBy(
      subareas.id,
      areas.id,
      areas.nombre,
      areas.slug,
      areas.orden,
      secciones.id,
      secciones.nombre
    )
    .orderBy(asc(secciones.id), asc(areas.orden), asc(subareas.id));

  const porArea = new Map<
    number,
    {
      id: number;
      nombre: string;
      slug: string;
      seccion: string;
      subareas: typeof subareasConPreguntas;
    }
  >();

  for (const subarea of subareasConPreguntas) {
    const grupo = porArea.get(subarea.areaId) ?? {
      id: subarea.areaId,
      nombre: subarea.areaNombre,
      slug: subarea.areaSlug,
      seccion: subarea.seccionNombre,
      subareas: [],
    };
    grupo.subareas.push(subarea);
    porArea.set(subarea.areaId, grupo);
  }

  const grupos = Array.from(porArea.values());
  const cantidadDisponibles = subareasConPreguntas.filter(
    (subarea) => subarea.preguntas > 0
  ).length;

  return (
    <main className="min-h-screen bg-canvas">
      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-7 md:py-14 lg:px-8">
        <header className="mb-10 max-w-2xl">
          <p className="eyebrow">Laboratorio de práctica</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink md:text-4xl">
            ¿Qué quieres reforzar?
          </h1>
          <p className="mt-2 text-base text-ink-muted">
            Elige una subárea para jugar con sus reactivos y conceptos.
          </p>
          <p className="mt-4 text-sm text-ink-subtle">
            {cantidadDisponibles} subáreas con preguntas aprobadas
          </p>
        </header>

        <div className="space-y-10">
          {grupos.map((grupo) => {
            const estilo = estiloDeArea(grupo.slug);
            return (
              <section key={grupo.id} aria-labelledby={`area-${grupo.slug}`}>
                <div className="mb-4 flex flex-wrap items-end justify-between gap-2 border-b border-line pb-3">
                  <div>
                    <p className="eyebrow">{grupo.seccion}</p>
                    <h2
                      id={`area-${grupo.slug}`}
                      className="mt-1 flex items-center gap-2 text-lg font-semibold text-ink"
                    >
                      <span
                        aria-hidden="true"
                        className={`h-2.5 w-2.5 rounded-full ${estilo.fondo}`}
                      />
                      {grupo.nombre}
                    </h2>
                  </div>
                  <span className="text-sm tabular-nums text-ink-subtle">
                    {grupo.subareas.length} subáreas
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {grupo.subareas.map((subarea) => {
                    const disponible = subarea.preguntas > 0;
                    const contenido = (
                      <>
                        <span className="flex items-start justify-between gap-3">
                          <span className="text-base font-semibold leading-snug text-ink">
                            {subarea.nombre}
                          </span>
                          {disponible && (
                            <span
                              aria-hidden="true"
                              className={`text-lg leading-none transition-transform group-hover:translate-x-0.5 ${estilo.texto}`}
                            >
                              →
                            </span>
                          )}
                        </span>
                        <span className="mt-4 text-sm text-ink-muted">
                          {disponible
                            ? `${subarea.preguntas} ${subarea.preguntas === 1 ? 'reactivo aprobado' : 'reactivos aprobados'}`
                            : 'Sin reactivos aprobados'}
                        </span>
                      </>
                    );

                    return disponible ? (
                      <Link
                        key={subarea.slug}
                        href={`/juegos/${subarea.slug}`}
                        className="card card-interactive group flex min-h-32 flex-col p-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        {contenido}
                      </Link>
                    ) : (
                      <div
                        key={subarea.slug}
                        aria-disabled="true"
                        className="card flex min-h-32 flex-col bg-surface-muted p-5 opacity-70"
                      >
                        {contenido}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        {grupos.length === 0 && (
          <p className="card p-6 text-sm text-ink-muted">
            No hay subáreas disponibles todavía.
          </p>
        )}
      </div>
    </main>
  );
}
