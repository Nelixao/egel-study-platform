import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAreaPorSlug } from '@/lib/queries';
import { estiloDeArea } from '@/lib/area-estilo';

type Props = {
  params: Promise<{ slug: string }>;
};

export default async function AreaPage({ params }: Props) {
  const { slug } = await params;
  const resultado = await getAreaPorSlug(slug);

  if (!resultado) notFound();

  const { area, subareas, seccion } = resultado;

  const estilo = estiloDeArea(area.slug);

  return (
    <main className="min-h-screen bg-canvas">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto max-w-3xl px-5 py-8">
          <Link
            href="/"
            className="btn btn-ghost -ml-3 mb-4 min-h-10 px-3 text-sm font-medium"
          >
            ← Inicio
          </Link>
          <p className="eyebrow">{seccion?.nombre}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink">
            {area.nombre}
          </h1>
          <div className="mt-4 flex items-center gap-3">
            <span
              className={`rounded-full px-3 py-1 text-sm font-medium ${estilo.fondoSuave} ${estilo.texto}`}
            >
              {area.totalReactivos} reactivos
            </span>
            <span className="text-sm text-ink-muted">
              {subareas.length} subáreas
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl space-y-8 px-5 py-10">
        {/* Descripción */}
        {area.descripcion && (
          <section className="card p-6">
            <h2 className="eyebrow mb-3">Descripción</h2>
            <p className="leading-relaxed text-ink">{area.descripcion}</p>
          </section>
        )}

        {/* Subáreas con temas */}
        <section className="space-y-4">
          <h2 className="px-1 text-lg font-semibold text-ink">
            Subáreas y temas
          </h2>

          {subareas.map((sub) => (
            <div key={sub.id} className="card overflow-hidden">
              <div className="border-b border-line px-6 py-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-ink">
                      {sub.nombre}
                    </h3>
                    {sub.descripcion && (
                      <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                        {sub.descripcion}
                      </p>
                    )}
                  </div>
                  <span className="whitespace-nowrap rounded-full bg-surface-muted px-2.5 py-1 text-xs font-medium text-ink-muted">
                    {sub.totalReactivos} reactivos
                  </span>
                </div>
              </div>

              {sub.temas && (
                <div className="px-6 py-4">
                  <p className="eyebrow mb-3">Temas</p>
                  <ul className="space-y-2">
                    {sub.temas.split('\n').map((tema, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-3 text-sm text-ink"
                      >
                        <span
                          className={`mt-2 h-1.5 w-1.5 flex-shrink-0 rounded-full ${estilo.fondo}`}
                        />
                        <span className="leading-snug">{tema}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="border-t border-line bg-surface-muted px-6 py-4">
                <Link
                  href={`/subarea/${sub.slug}`}
                  className="text-sm font-semibold text-accent-ink hover:underline"
                >
                  Ver preguntas de esta subárea →
                </Link>
              </div>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
