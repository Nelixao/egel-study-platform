/**
 * Limpieza de contenido — Paso 1 de la auditoría.
 *
 * Uso:
 *   npx dotenv -e .env.local -- tsx scripts/limpieza-paso1.ts             # solo muestra el plan (no escribe)
 *   npx dotenv -e .env.local -- tsx scripts/limpieza-paso1.ts --aplicar   # aplica todo en UNA transacción
 *
 * Seguridad:
 * - Antes de tocar nada verifica que la BD esté exactamente como se auditó
 *   (contenidos idénticos, subárea de origen esperada, etc.). Si algo no
 *   coincide, aborta sin escribir.
 * - Todo se aplica en una sola transacción: o se aplica completo o nada.
 * - "Retirar" NO borra: marca la pregunta como borrador (es_borrador = true),
 *   así desaparece de la práctica pero sigue en /admin/borradores para
 *   revisarla, corregirla o reactivarla.
 */
import { and, eq, inArray, sql } from 'drizzle-orm';
import { db } from '../src/db';
import { lecciones, preguntas, subareas } from '../src/db/schema';

const APLICAR = process.argv.includes('--aplicar');

// ── A. Lecciones duplicadas (contenido idéntico byte a byte) ─────────────────
// Se conserva la más antigua (id menor) y se borran las copias.
const LECCIONES_DUPLICADAS = [
  { conservar: 15, borrar: [18, 19] }, // Ingeniería de software: proceso, requerimientos…
  { conservar: 23, borrar: [24] }, // Programación, Compiladores y Sistemas Operativos
  { conservar: 29, borrar: [30] }, // Comprensión Lectora Avanzada: Participación Social
];

// ── B. Preguntas duplicadas (mismo enunciado, mismas opciones y respuesta) ───
// Se conserva la de id menor. (Las de redacción que comparten consigna
// "Selecciona la oración redactada correctamente" NO son duplicadas: sus
// opciones son distintas, así que no se tocan.)
const PREGUNTAS_DUPLICADAS: { conservar: number; borrar: number[] }[] = [
  ...[143, 144, 145, 146, 147, 148, 149, 150, 151, 152].map((id) => ({
    conservar: id,
    borrar: [id + 30, id + 40], // 173–182 y 183–192
  })),
  ...[223, 224, 225, 226, 228, 229, 231, 232].map((id) => ({
    conservar: id,
    borrar: [id + 10], // 233–242
  })),
  { conservar: 283, borrar: [286] },
  { conservar: 284, borrar: [287] },
  { conservar: 285, borrar: [288] },
];

// ── C. Preguntas en la subárea equivocada ───────────────────────────────────
const MOVIMIENTOS: { desde: string; hacia: string; ids: number[]; motivo: string }[] = [
  {
    desde: 'circuitos',
    hacia: 'programacion',
    ids: [75, 76, 78, 79, 80, 83, 84, 85, 86, 87, 88, 89],
    motivo: 'Sistemas operativos (núcleo, llamadas al sistema, arranque)',
  },
  {
    desde: 'circuitos',
    hacia: 'arquitectura',
    ids: [77, 82],
    motivo: 'Memoria virtual y paginación (jerarquía de memoria)',
  },
  {
    desde: 'circuitos',
    hacia: 'arquitectura',
    ids: [163, 165],
    motivo: 'Sistemas numéricos y complemento a dos (temario de Arquitectura)',
  },
  {
    desde: 'arquitectura',
    hacia: 'datos-algoritmos',
    ids: [94, 95, 96, 97, 139, 140, 141],
    motivo: 'Estructuras de datos y notación O',
  },
  {
    desde: 'ing-software',
    hacia: 'programacion',
    ids: [134, 135, 136],
    motivo: 'Sistemas operativos (procesos, llamadas al sistema, procfs)',
  },
];

// ── D. Preguntas a retirar (pasan a borrador; NO se borran) ─────────────────
const RETIROS: { motivo: string; ids: number[] }[] = [
  {
    motivo: 'Rotas: citan "el texto", "la guía", "el libro" o "el editor" que no se muestran',
    ids: [81, 98, 103, 137, 138, 142],
  },
  {
    motivo: 'Fuera del temario: Office, Word, Excel y presentaciones',
    ids: [482, 493, 496, 497, 498, 499, 500, 503, 509, 512, 513, 514, 515, 516, 518, 519, 520, 522, 523, 524, 535, 538, 539],
  },
  {
    motivo: 'Fuera del temario: licencias, apps de código abierto, historia y siglas',
    ids: [467, 468, 481, 484, 485, 486, 487, 488, 489, 490, 491, 492, 495, 504, 508],
  },
  {
    motivo: 'Alfabetización informática básica ("software de aplicación vs. sistema")',
    ids: [456, 457, 458, 459, 460, 461, 464, 465, 466, 469, 471, 494, 502, 505, 506, 507, 536, 537],
  },
  {
    motivo: 'Redes: trivia histórica o tecnología obsoleta (Frame Relay, RS-232, Baudot, BPDU…)',
    ids: [541, 557, 561, 570, 574, 588, 594, 597, 607, 616],
  },
  {
    motivo: 'Trivia de marcas o términos de usuario (spam, antivirus comerciales)',
    ids: [501, 521],
  },
];

// ────────────────────────────────────────────────────────────────────────────

const corto = (t: string, n = 95) => {
  const limpio = t.replace(/\s+/g, ' ').trim();
  return limpio.length > n ? `${limpio.slice(0, n - 1)}…` : limpio;
};

const errores: string[] = [];
function verificar(condicion: boolean, mensaje: string) {
  if (!condicion) errores.push(mensaje);
}

async function main() {
  console.log(APLICAR ? '⚠️  MODO APLICAR\n' : '🔍 MODO VISTA PREVIA (no se escribe nada)\n');

  const slugAId = new Map(
    (await db.select({ id: subareas.id, slug: subareas.slug }).from(subareas)).map((s) => [s.slug, s.id])
  );
  const idASlug = new Map([...slugAId].map(([slug, id]) => [id, slug]));

  // ── A ──
  console.log('══ A. LECCIONES DUPLICADAS A BORRAR ══');
  const idsLecciones = LECCIONES_DUPLICADAS.flatMap((g) => [g.conservar, ...g.borrar]);
  const filasLecciones = await db
    .select({
      id: lecciones.id,
      titulo: lecciones.titulo,
      hash: sql<string>`md5(${lecciones.contenido})`,
      largo: sql<number>`length(${lecciones.contenido})::int`,
    })
    .from(lecciones)
    .where(inArray(lecciones.id, idsLecciones));
  const leccionPorId = new Map(filasLecciones.map((l) => [l.id, l]));

  for (const g of LECCIONES_DUPLICADAS) {
    const base = leccionPorId.get(g.conservar);
    verificar(Boolean(base), `Lección ${g.conservar} (a conservar) no existe`);
    console.log(`  Conservar #${g.conservar}: "${base?.titulo}" (${base?.largo} car.)`);
    for (const id of g.borrar) {
      const copia = leccionPorId.get(id);
      verificar(Boolean(copia), `Lección ${id} no existe`);
      verificar(copia?.hash === base?.hash, `Lección ${id} ya NO es idéntica a ${g.conservar}`);
      console.log(`    ✗ borrar #${id}  (contenido idéntico: ${copia?.hash === base?.hash ? 'sí' : 'NO'})`);
    }
  }
  const idsLeccionesABorrar = LECCIONES_DUPLICADAS.flatMap((g) => g.borrar);
  const apuntanALeccionBorrada = await db
    .select({ id: preguntas.id, leccionId: preguntas.leccionId })
    .from(preguntas)
    .where(inArray(preguntas.leccionId, idsLeccionesABorrar));
  console.log(
    `  Preguntas vinculadas a lecciones que se borran: ${apuntanALeccionBorrada.length}` +
      (apuntanALeccionBorrada.length ? ' (se re-vincularán a la lección conservada)' : '')
  );

  // ── B ──
  console.log('\n══ B. PREGUNTAS DUPLICADAS A BORRAR ══');
  const idsPregDup = PREGUNTAS_DUPLICADAS.flatMap((g) => [g.conservar, ...g.borrar]);
  const filasDup = await db
    .select({
      id: preguntas.id,
      subareaId: preguntas.subareaId,
      enunciado: preguntas.enunciado,
      firma: sql<string>`md5(lower(trim(${preguntas.enunciado})) || ${preguntas.opcionA} || ${preguntas.opcionB} || ${preguntas.opcionC} || ${preguntas.respuestaCorrecta})`,
    })
    .from(preguntas)
    .where(inArray(preguntas.id, idsPregDup));
  const dupPorId = new Map(filasDup.map((p) => [p.id, p]));
  for (const g of PREGUNTAS_DUPLICADAS) {
    const base = dupPorId.get(g.conservar);
    verificar(Boolean(base), `Pregunta ${g.conservar} (a conservar) no existe`);
    for (const id of g.borrar) {
      const copia = dupPorId.get(id);
      verificar(Boolean(copia), `Pregunta ${id} no existe`);
      verificar(copia?.firma === base?.firma, `Pregunta ${id} ya NO es idéntica a ${g.conservar}`);
    }
    console.log(
      `  [${idASlug.get(base?.subareaId ?? -1)}] conservar #${g.conservar}, borrar ${g.borrar.map((i) => `#${i}`).join(', ')} — ${corto(base?.enunciado ?? '?', 70)}`
    );
  }
  const idsPregABorrar = PREGUNTAS_DUPLICADAS.flatMap((g) => g.borrar);
  console.log(`  Total a borrar: ${idsPregABorrar.length}`);

  // ── C ──
  console.log('\n══ C. PREGUNTAS A MOVER DE SUBÁREA ══');
  for (const m of MOVIMIENTOS) {
    verificar(slugAId.has(m.desde) && slugAId.has(m.hacia), `Subárea ${m.desde} o ${m.hacia} no existe`);
    const filas = await db
      .select({ id: preguntas.id, subareaId: preguntas.subareaId, enunciado: preguntas.enunciado, leccionId: preguntas.leccionId })
      .from(preguntas)
      .where(inArray(preguntas.id, m.ids));
    console.log(`  ${m.desde} → ${m.hacia}  (${m.ids.length}) — ${m.motivo}`);
    for (const id of m.ids) {
      const p = filas.find((f) => f.id === id);
      verificar(Boolean(p), `Pregunta ${id} no existe`);
      verificar(p?.subareaId === slugAId.get(m.desde), `Pregunta ${id} ya no está en ${m.desde}`);
      verificar(p?.leccionId == null, `Pregunta ${id} tiene lección vinculada; revisar a mano`);
      console.log(`    #${id}  ${corto(p?.enunciado ?? '?')}`);
    }
  }

  // ── D ──
  console.log('\n══ D. PREGUNTAS A RETIRAR (pasan a borrador, NO se borran) ══');
  const idsRetiro = RETIROS.flatMap((r) => r.ids);
  const filasRetiro = await db
    .select({ id: preguntas.id, subareaId: preguntas.subareaId, enunciado: preguntas.enunciado, esBorrador: preguntas.esBorrador })
    .from(preguntas)
    .where(inArray(preguntas.id, idsRetiro));
  for (const r of RETIROS) {
    console.log(`  ${r.motivo} (${r.ids.length})`);
    for (const id of r.ids) {
      const p = filasRetiro.find((f) => f.id === id);
      verificar(Boolean(p), `Pregunta ${id} no existe`);
      console.log(`    #${id} [${idASlug.get(p?.subareaId ?? -1)}]${p?.esBorrador ? ' (ya era borrador)' : ''} ${corto(p?.enunciado ?? '?', 85)}`);
    }
  }

  // Ningún id debe aparecer en dos acciones distintas.
  const todos = [...idsPregABorrar, ...MOVIMIENTOS.flatMap((m) => m.ids), ...idsRetiro];
  verificar(new Set(todos).size === todos.length, 'Hay ids de preguntas repetidos entre acciones');

  // ── Resumen por subárea ──
  const antes = await db
    .select({ slug: subareas.slug, n: sql<number>`count(${preguntas.id})::int` })
    .from(subareas)
    .leftJoin(preguntas, and(eq(preguntas.subareaId, subareas.id), eq(preguntas.esBorrador, false)))
    .groupBy(subareas.slug, subareas.id)
    .orderBy(subareas.id);
  const delta = new Map<string, number>();
  const sumar = (slug: string, n: number) => delta.set(slug, (delta.get(slug) ?? 0) + n);
  for (const p of filasDup) if (idsPregABorrar.includes(p.id)) sumar(idASlug.get(p.subareaId!)!, -1);
  for (const m of MOVIMIENTOS) {
    sumar(m.desde, -m.ids.length);
    sumar(m.hacia, m.ids.length);
  }
  for (const p of filasRetiro) if (!p.esBorrador) sumar(idASlug.get(p.subareaId!)!, -1);

  console.log('\n══ PREGUNTAS APROBADAS POR SUBÁREA (antes → después) ══');
  for (const s of antes) {
    const d = delta.get(s.slug) ?? 0;
    console.log(`  ${s.slug.padEnd(18)} ${String(s.n).padStart(4)} → ${String(s.n + d).padStart(4)}  ${d === 0 ? '' : d > 0 ? `(+${d})` : `(${d})`}`);
  }
  console.log(
    `\nResumen: ${idsLeccionesABorrar.length} lecciones borradas, ${idsPregABorrar.length} preguntas borradas, ` +
      `${MOVIMIENTOS.reduce((n, m) => n + m.ids.length, 0)} movidas, ${idsRetiro.length} retiradas a borrador.`
  );

  if (errores.length) {
    console.error(`\n❌ La BD no coincide con lo auditado. No se aplicará nada:\n  - ${errores.join('\n  - ')}`);
    process.exit(1);
  }

  if (!APLICAR) {
    console.log('\n✅ Verificaciones OK. Para aplicar: añade --aplicar');
    process.exit(0);
  }

  await db.transaction(async (tx) => {
    for (const g of LECCIONES_DUPLICADAS) {
      await tx.update(preguntas).set({ leccionId: g.conservar }).where(inArray(preguntas.leccionId, g.borrar));
    }
    await tx.delete(lecciones).where(inArray(lecciones.id, idsLeccionesABorrar));
    await tx.delete(preguntas).where(inArray(preguntas.id, idsPregABorrar));
    for (const m of MOVIMIENTOS) {
      await tx
        .update(preguntas)
        .set({ subareaId: slugAId.get(m.hacia)! })
        .where(and(inArray(preguntas.id, m.ids), eq(preguntas.subareaId, slugAId.get(m.desde)!)));
    }
    await tx.update(preguntas).set({ esBorrador: true }).where(inArray(preguntas.id, idsRetiro));
  });

  console.log('\n✅ Limpieza aplicada.');
  process.exit(0);
}

main().catch((err) => {
  console.error('❌ Error:', err);
  process.exit(1);
});
