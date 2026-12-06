import Link from 'next/link';
import { db } from '@/db';
import { documentos, areas } from '@/db/schema';
import { desc, eq } from 'drizzle-orm';
import UploadForm from './UploadForm';

const coloresPortada = [
  'bg-area-redes-soft text-area-redes',
  'bg-accent-soft text-accent-ink',
  'bg-area-hardware-soft text-area-hardware',
  'bg-area-software-soft text-area-software',
  'bg-area-lenguaje-soft text-area-lenguaje',
] as const;

function obtenerColoresPortada(titulo: string) {
  let hash = 0;
  for (let indice = 0; indice < titulo.length; indice += 1) {
    hash = (hash * 31 + titulo.charCodeAt(indice)) | 0;
  }
  return coloresPortada[Math.abs(hash) % coloresPortada.length];
}

export default async function BibliotecaPage() {
  const todosDocumentos = await db
    .select({
      id: documentos.id,
      titulo: documentos.titulo,
      autor: documentos.autor,
      archivoUrl: documentos.archivoUrl,
      creadoEn: documentos.creadoEn,
      areaNombre: areas.nombre,
    })
    .from(documentos)
    .leftJoin(areas, eq(documentos.areaId, areas.id))
    .orderBy(desc(documentos.creadoEn));

  const todasAreas = await db.select().from(areas);

  return (
    <main className="min-h-screen bg-canvas">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-accent-ink">
              Tu espacio de lectura
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              Biblioteca
            </h1>
            <p className="mt-2 max-w-xl leading-relaxed text-ink-muted">
              Reúne tus libros y materiales de estudio en un solo lugar. El texto
              se extrae automáticamente para ayudarte a practicar.
            </p>
          </div>
          <a
            href="#subir-pdf"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-card bg-accent px-5 py-3.5 text-sm font-semibold text-on-accent transition hover:-translate-y-0.5 hover:brightness-110"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 16V4m0 0L7 9m5-5 5 5M5 14v4a2 2 0 002 2h10a2 2 0 002-2v-4"
              />
            </svg>
            Subir nuevo PDF
          </a>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-12 px-6 py-10">
        <section id="subir-pdf" className="scroll-mt-24">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-accent/15 bg-accent-soft text-accent-ink">
              <svg
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.8}
                  d="M12 16V4m0 0L7 9m5-5 5 5M5 14v4a2 2 0 002 2h10a2 2 0 002-2v-4"
                />
              </svg>
            </div>
            <div>
              <h2 className="font-semibold text-ink">Añade a tu biblioteca</h2>
              <p className="text-sm text-ink-muted">
                Sube un PDF para tenerlo siempre a mano.
              </p>
            </div>
          </div>
          <UploadForm areas={todasAreas} />
        </section>

        <section>
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
                Colección
              </p>
              <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">
                Tus libros
              </h2>
            </div>
            <span className="rounded-full border border-line bg-surface-muted px-3 py-1 text-xs font-medium text-ink-muted">
              {todosDocumentos.length}{' '}
              {todosDocumentos.length === 1 ? 'documento' : 'documentos'}
            </span>
          </div>

          {todosDocumentos.length === 0 ? (
            <div className="card rounded-card border-dashed p-10 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-card bg-accent-soft text-accent-ink">
                <svg
                  className="h-6 w-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.7}
                    d="M7 3.75h6.5L19 9.25v11A1.75 1.75 0 0117.25 22h-10.5A1.75 1.75 0 015 20.25V5.5A1.75 1.75 0 016.75 3.75zM13 4v5.5h5.5"
                  />
                </svg>
              </div>
              <p className="font-medium text-ink">
                Tu próxima lectura empieza aquí.
              </p>
              <p className="mt-2 text-sm text-ink-muted">
                Sube tu primer PDF y aparecerá en esta colección.
              </p>
              <a
                href="#subir-pdf"
                className="mt-5 inline-flex items-center gap-2 rounded-xl border border-line bg-surface-muted px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-surface-muted"
              >
                Ir a subir PDF
              </a>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 xl:grid-cols-5">
              {todosDocumentos.map((doc) => (
                <Link
                  key={doc.id}
                  href={`/biblioteca/${doc.id}`}
                  className="group card card-interactive p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:p-4"
                >
                  <div
                    className={`relative mb-4 aspect-[3/4] overflow-hidden rounded-card border border-line ${obtenerColoresPortada(doc.titulo)}`}
                  >
                    <div className="absolute inset-y-0 left-0 w-2 bg-current opacity-20" />
                    <div className="absolute inset-0 flex flex-col items-center justify-center px-5 py-6 text-center">
                      <span className="mb-3 h-0.5 w-8 rounded-full bg-current opacity-60" />
                      <span className="line-clamp-5 font-serif text-base font-semibold leading-snug tracking-wide sm:text-lg">
                        {doc.titulo}
                      </span>
                      <span className="mt-4 h-px w-8 bg-current opacity-60" />
                    </div>
                  </div>

                  <div className="min-w-0 px-1 pb-1">
                    <h3 className="line-clamp-2 min-h-10 text-sm font-semibold leading-snug text-ink sm:text-base">
                      {doc.titulo}
                    </h3>
                    <p className="mt-1 truncate text-xs text-ink-muted">
                      {doc.autor || 'Autor desconocido'}
                    </p>
                    <div className="mt-3 flex min-h-6 items-center justify-between gap-2">
                      {doc.areaNombre ? (
                        <span className="max-w-full truncate rounded-full border border-line bg-surface-muted px-2.5 py-1 text-[11px] font-medium text-ink-muted">
                          {doc.areaNombre}
                        </span>
                      ) : (
                        <span className="text-[11px] text-ink-subtle">
                          Sin área
                        </span>
                      )}
                      <svg
                        className="h-4 w-4 shrink-0 text-ink-subtle transition group-hover:translate-x-0.5 group-hover:text-accent-ink"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M5 12h14m-6-6 6 6-6 6"
                        />
                      </svg>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}