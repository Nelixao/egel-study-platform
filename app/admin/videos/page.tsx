import Link from 'next/link';
import { db } from '@/db';
import { subareas, areas } from '@/db/schema';
import { asc, eq } from 'drizzle-orm';
import { actualizarVideoSubarea } from '@/app/actions/subareas';
import EliminarVideoButton from './EliminarVideoButton';

export const dynamic = 'force-dynamic';

export default async function AdminVideosPage() {
  const todasSubareas = await db
    .select({
      id: subareas.id,
      nombre: subareas.nombre,
      slug: subareas.slug,
      videoUrl: subareas.videoUrl,
      areaNombre: areas.nombre,
      areaSlug: areas.slug,
    })
    .from(subareas)
    .leftJoin(areas, eq(subareas.areaId, areas.id))
    .orderBy(asc(areas.orden), asc(subareas.id));

  return (
    <main className="bg-canvas min-h-screen">
      <header className="border-b border-line bg-surface sticky top-16 z-40">
        <div className="max-w-3xl mx-auto px-5 py-4">
          <h1 className="text-2xl font-semibold text-ink tracking-tight">
            Videos por subárea
          </h1>
          <p className="text-sm text-ink-muted mt-0.5">
            Pega la URL de YouTube o Vimeo para cada tema
          </p>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-5 py-6 space-y-4">
        <div className="card rounded-card p-4 text-sm text-ink-muted">
          <strong className="text-ink">Acepta:</strong> youtube.com/watch?v=...,
          youtu.be/..., vimeo.com/..., o cualquier URL con iframe compatible.
        </div>

        {todasSubareas.map((sub) => (
          <section
            key={sub.id}
            className="card rounded-card p-5 animate-slide-up"
          >
            <div className="mb-3">
              <p className="text-xs font-semibold text-ink-muted uppercase tracking-wide">
                {sub.areaNombre}
              </p>
              <h2 className="font-semibold text-ink mt-0.5">
                {sub.nombre}
              </h2>
            </div>

            <form
              action={async (formData) => {
                'use server';
                await actualizarVideoSubarea(formData);
              }}
              className="divide-y divide-line"
            >
              <input type="hidden" name="subareaId" value={sub.id} />
              <div className="flex gap-2">
                <input
                  type="url"
                  name="videoUrl"
                  defaultValue={sub.videoUrl || ''}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="flex-1 rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-accent/40"
                />
                <button
                  type="submit"
                  className="whitespace-nowrap rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-on-accent transition hover:brightness-110 tap-scale"
                >
                  {sub.videoUrl ? 'Actualizar' : 'Guardar'}
                </button>
              </div>

              {sub.videoUrl && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-success" />
                  <span className="text-success font-medium">
                    Video configurado
                  </span>
                  <Link
                    href={`/subarea/${sub.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent-ink hover:underline ml-auto"
                  >
                    Ver en la subárea →
                  </Link>
                </div>
              )}
            </form>

            {sub.videoUrl && (
              <div className="mt-4 border-t border-line pt-4">
                <EliminarVideoButton subareaId={sub.id} />
              </div>
            )}
          </section>
        ))}
      </div>
    </main>
  );
}