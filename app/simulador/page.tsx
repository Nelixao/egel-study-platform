export const dynamic = 'force-dynamic';

import Link from 'next/link';
import { db } from '@/db';
import { secciones, areas, subareas } from '@/db/schema';
import { asc } from 'drizzle-orm';
import SimuladorForm from './SimuladorForm';

export default async function SimuladorPage() {
  const todasSecciones = await db
    .select()
    .from(secciones)
    .orderBy(asc(secciones.id));
  const todasAreas = await db.select().from(areas).orderBy(asc(areas.orden));
  const todasSubareas = await db.select().from(subareas);

  const estructura = todasSecciones.map((s) => ({
    ...s,
    areas: todasAreas
      .filter((a) => a.seccionId === s.id)
      .map((a) => ({
        ...a,
        subareas: todasSubareas.filter((sub) => sub.areaId === a.id),
      })),
  }));

  return (
    <main className="min-h-screen bg-canvas">
      <header className="mx-auto max-w-3xl px-4 pb-2 pt-10 sm:px-6 sm:pt-14">
        <Link
          href="/"
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-accent-ink hover:text-accent-hover"
        >
          <span aria-hidden="true">←</span>
          Volver al inicio
        </Link>
        <p className="eyebrow">Simulador</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink md:text-4xl">
          Zona de Práctica
        </h1>
        <p className="mt-2 text-base text-ink-muted">
          Elige entre practicar con feedback inmediato o simular un examen cronometrado.
        </p>
      </header>

      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <SimuladorForm estructura={estructura} />
      </div>
    </main>
  );
}
