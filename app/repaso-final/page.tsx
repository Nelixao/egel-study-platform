export const dynamic = 'force-dynamic';

import { asc, desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { areas, lecciones, subareas } from '@/db/schema';
import {
  dividirEnSecciones,
  esTituloResumen,
  extraerResumen,
} from '@/components/leccion/secciones';
import { estiloDeSubarea } from '@/lib/area-estilo';
import FallosFrecuentes from './FallosFrecuentes';
import { TextoConNegritas } from './TextoConNegritas';

export const metadata = {
  title: 'Repaso final — EGEL ICOMPU',
  description: 'Puntos clave y fallos frecuentes de cada subárea, para leer antes del examen.',
};

const PUNTOS = 5;

type Leccion = { subareaId: number | null; contenido: string; creadoEn: Date | null; id: number };

/**
 * Puntos clave: la lista de la sección "Resumen" de la lección más reciente;
 * si no tiene, las primeras negritas de las lecciones de la subárea.
 */
function puntosClave(leccionesSubarea: Leccion[]): string[] {
  const recientes = [...leccionesSubarea].sort(
    (a, b) => (b.creadoEn?.getTime() ?? 0) - (a.creadoEn?.getTime() ?? 0) || b.id - a.id
  );
  const masReciente = recientes[0];
  if (masReciente) {
    const resumen = dividirEnSecciones(masReciente.contenido).find((seccion) =>
      esTituloResumen(seccion.titulo)
    );
    const puntos = resumen ? extraerResumen(resumen.markdown)?.puntos ?? [] : [];
    if (puntos.length > 0) return puntos.slice(0, PUNTOS).map((punto) => punto.completo);
  }

  const negritas: string[] = [];
  for (const leccion of leccionesSubarea) {
    for (const [, texto] of leccion.contenido.matchAll(/\*\*(.+?)\*\*/g)) {
      const limpio = texto.trim().replace(/:$/, '');
      if (limpio.length > 2 && !negritas.includes(limpio)) negritas.push(limpio);
      if (negritas.length === PUNTOS) return negritas.map((negrita) => `**${negrita}**`);
    }
  }
  return negritas.map((negrita) => `**${negrita}**`);
}

export default async function RepasoFinalPage() {
  const [todasSubareas, todasLecciones] = await Promise.all([
    db
      .select({
        id: subareas.id,
        nombre: subareas.nombre,
        slug: subareas.slug,
        totalReactivos: subareas.totalReactivos,
        area: areas.nombre,
      })
      .from(subareas)
      .leftJoin(areas, eq(subareas.areaId, areas.id))
      .orderBy(desc(subareas.totalReactivos), asc(subareas.nombre)),
    db
      .select({
        id: lecciones.id,
        subareaId: lecciones.subareaId,
        contenido: lecciones.contenido,
        creadoEn: lecciones.creadoEn,
      })
      .from(lecciones)
      .orderBy(asc(lecciones.orden), asc(lecciones.id)),
  ]);

  const tarjetas = todasSubareas.map((subarea) => ({
    ...subarea,
    puntos: puntosClave(todasLecciones.filter((leccion) => leccion.subareaId === subarea.id)),
  }));

  return (
    <main className="bg-canvas min-h-screen">
      <section className="border-b border-line">
        <div className="mx-auto max-w-2xl px-4 py-8 sm:px-5 md:py-12">
          <p className="eyebrow">Repaso final</p>
          <h1 className="mt-2 text-3xl font-semibold leading-tight tracking-tight text-ink md:text-4xl">
            Lo esencial antes del examen
          </h1>
          <p className="mt-3 leading-relaxed text-ink-muted">
            Solo para leer: los puntos clave de cada subárea y las preguntas que más has fallado,
            de la que más pesa a la que menos.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-5">
        <nav aria-labelledby="indice-repaso" className="card rounded-card p-5">
          <h2 id="indice-repaso" className="text-sm font-semibold text-ink">
            Índice
          </h2>
          <ol className="mt-3 grid gap-1 sm:grid-cols-2">
            {tarjetas.map((tarjeta) => (
              <li key={tarjeta.id}>
                <a
                  href={`#${tarjeta.slug}`}
                  className="flex min-h-10 items-center justify-between gap-3 rounded-card px-2 py-1.5 text-sm text-ink hover:bg-surface-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <span>
                    {tarjeta.nombre}
                    {tarjeta.area && (
                      <span className="block text-xs text-ink-subtle">{tarjeta.area}</span>
                    )}
                  </span>
                  <span className="shrink-0 text-xs tabular-nums text-ink-subtle">
                    {tarjeta.totalReactivos}
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="mt-8 space-y-8">
          {tarjetas.map((tarjeta) => {
            const estilo = estiloDeSubarea(tarjeta.slug);
            return (
              <article
                key={tarjeta.id}
                id={tarjeta.slug}
                className="card scroll-mt-20 rounded-card p-5 sm:p-7"
              >
                <p className={`eyebrow ${estilo.texto}`}>
                  {tarjeta.area ? `${tarjeta.area} · ` : ''}
                  {tarjeta.totalReactivos} reactivos
                </p>
                <h2 className="mt-1 text-xl font-bold leading-snug tracking-tight text-ink">
                  {tarjeta.nombre}
                </h2>

                <h3 className="mt-6 text-sm font-semibold uppercase tracking-[0.1em] text-ink-muted">
                  Puntos clave
                </h3>
                {tarjeta.puntos.length > 0 ? (
                  <ol className="mt-3 list-decimal space-y-2.5 pl-5 text-[15px] leading-relaxed text-ink marker:text-ink-subtle">
                    {tarjeta.puntos.map((punto, indice) => (
                      <li key={indice}>
                        <TextoConNegritas texto={punto} />
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="mt-3 text-sm text-ink-subtle">Esta subárea aún no tiene lecciones.</p>
                )}

                <h3 className="mt-8 mb-3 text-sm font-semibold uppercase tracking-[0.1em] text-ink-muted">
                  Mis fallos frecuentes
                </h3>
                <FallosFrecuentes slug={tarjeta.slug} />

                <p className="mt-6 text-right">
                  <a href="#indice-repaso" className="text-sm font-medium text-accent-ink hover:text-accent-hover">
                    ↑ Volver al índice
                  </a>
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </main>
  );
}
