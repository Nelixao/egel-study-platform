'use server';

import { db } from '@/db';
import { lecciones, subareas } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth-guard';

export async function crearLeccion(formData: FormData) {
  await requireAdmin();

  const subareaId = Number(formData.get('subareaId'));
  const titulo = String(formData.get('titulo') ?? '').trim();
  const contenido = String(formData.get('contenido') ?? '').trim();
  const orden = Number(formData.get('orden') || 0);

  if (!Number.isInteger(subareaId) || subareaId < 1 || !titulo || !contenido || !Number.isInteger(orden)) {
    return { error: 'Faltan campos obligatorios' };
  }

  await db.insert(lecciones).values({
    subareaId,
    titulo,
    contenido,
    orden,
  });

  revalidatePath('/admin/lecciones');
  revalidatePath('/subarea/[slug]', 'page');
  return { success: true };
}

export async function eliminarLeccion(id: number) {
  await requireAdmin();

  if (!Number.isInteger(id) || id < 1) {
    return { error: 'El identificador de la lección no es válido' };
  }

  const [leccion] = await db
    .select({ id: lecciones.id })
    .from(lecciones)
    .where(eq(lecciones.id, id))
    .limit(1);

  if (!leccion) {
    return { error: 'No se encontró la lección' };
  }

  await db.delete(lecciones).where(eq(lecciones.id, id));
  revalidatePath('/admin/lecciones');
  revalidatePath('/subarea/[slug]', 'page');
  return { success: true };
}
export async function actualizarLeccion(formData: FormData) {
  await requireAdmin();

  const id = Number(formData.get('id'));
  const subareaId = Number(formData.get('subareaId'));
  const titulo = String(formData.get('titulo') ?? '').trim();
  const contenido = String(formData.get('contenido') ?? '').trim();
  const orden = Number(formData.get('orden') || 0);

  if (
    !Number.isInteger(id) ||
    id < 1 ||
    !Number.isInteger(subareaId) ||
    subareaId < 1 ||
    !titulo ||
    !contenido ||
    !Number.isInteger(orden)
  ) {
    return { error: 'Faltan campos obligatorios' };
  }

  const [leccionAnterior] = await db
    .select({ subareaId: lecciones.subareaId })
    .from(lecciones)
    .where(eq(lecciones.id, id))
    .limit(1);

  if (!leccionAnterior) {
    return { error: 'No se encontró la lección' };
  }

  const [subareaNueva] = await db
    .select({ slug: subareas.slug })
    .from(subareas)
    .where(eq(subareas.id, subareaId))
    .limit(1);

  if (!subareaNueva) {
    return { error: 'No se encontró la subárea seleccionada' };
  }

  const [subareaAnterior] = leccionAnterior.subareaId
    ? await db
        .select({ slug: subareas.slug })
        .from(subareas)
        .where(eq(subareas.id, leccionAnterior.subareaId))
        .limit(1)
    : [null];

  const resultado = await db
    .update(lecciones)
    .set({ subareaId, titulo, contenido, orden })
    .where(eq(lecciones.id, id))
    .returning({ id: lecciones.id });

  if (resultado.length === 0) {
    return { error: 'No se encontró la lección' };
  }

  revalidatePath('/admin/lecciones');
  revalidatePath('/admin/lecciones/' + id + '/editar');
  for (const slug of new Set([subareaAnterior?.slug, subareaNueva.slug])) {
    if (!slug) continue;
    revalidatePath(`/subarea/${slug}`);
    revalidatePath(`/subarea/${slug}/${id}`);
  }
  return { success: true };
}

export type AgregarNotaErrorResult =
  | { success: true }
  | { error: string };

export async function agregarNotaError(
  leccionId: number,
  nota: string
): Promise<AgregarNotaErrorResult> {
  // Sin requireAdmin: se usa desde la práctica pública (EstudioErrorModal).
  if (!Number.isSafeInteger(leccionId) || leccionId < 1) {
    return { error: 'El identificador de la lección no es válido.' };
  }

  if (typeof nota !== 'string' || !nota.trim() || nota.trim().length > 10000) {
    return { error: 'Escribe una nota de hasta 10,000 caracteres.' };
  }

  const [leccion] = await db
    .select({
      id: lecciones.id,
      contenido: lecciones.contenido,
      subareaSlug: subareas.slug,
    })
    .from(lecciones)
    .leftJoin(subareas, eq(lecciones.subareaId, subareas.id))
    .where(eq(lecciones.id, leccionId))
    .limit(1);

  if (!leccion) {
    return { error: 'No se encontró la lección vinculada.' };
  }

  const fecha = new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'long',
  }).format(new Date());
  const separador = leccion.contenido.trim() ? '\n\n---\n\n' : '';
  const contenidoActualizado = `${leccion.contenido.trimEnd()}${separador}### Nota de estudio (${fecha})\n\n${nota.trim()}`;

  const actualizacion = await db
    .update(lecciones)
    .set({ contenido: contenidoActualizado })
    .where(eq(lecciones.id, leccionId))
    .returning({ id: lecciones.id });

  if (actualizacion.length === 0) {
    return { error: 'No se encontró la lección vinculada.' };
  }

  revalidatePath('/subarea/[slug]/[leccionId]', 'page');
  revalidatePath(`/admin/lecciones/${leccionId}/editar`);
  if (leccion.subareaSlug) {
    revalidatePath(`/subarea/${leccion.subareaSlug}/${leccionId}`);
  }

  return { success: true };
}