/**
 * Limpieza de contenido — Fase 2.
 *
 *   1. Divide la lección 11 ("Ciclo de vida del software", ~159 000 car.) en
 *      una lección por cada sección principal (encabezado de nivel 1, "# ").
 *   2. Fusiona las 5 lecciones de Circuitos en 3 (Análisis, Electrónica,
 *      Lógica digital). El contenido nuevo está en scripts/contenido/fase2/.
 *   3. Asigna el campo `orden` de todas las subáreas, de lo básico a lo avanzado.
 *
 * Uso:
 *   npx dotenv -e .env.local -- tsx scripts/limpieza-paso2.ts             # vista previa (no escribe)
 *   npx dotenv -e .env.local -- tsx scripts/limpieza-paso2.ts --aplicar   # aplica en UNA transacción
 *
 * Antes de escribir verifica que la BD siga exactamente como se auditó
 * (largos de las lecciones, secciones de la lección 11, preguntas vinculadas).
 * Si algo no coincide, aborta sin tocar nada.
 */
import fs from 'node:fs';
import path from 'node:path';
import { eq, inArray } from 'drizzle-orm';
import { db } from '../src/db';
import { lecciones, preguntas, subareas } from '../src/db/schema';

const APLICAR = process.argv.includes('--aplicar');

// ── 1. División de la lección 11 ────────────────────────────────────────────
const LECCION_A_DIVIDIR = { id: 11, largoAuditado: 158938 };

/** Secciones esperadas, en el orden en que aparecen en la lección 11. */
const SECCIONES_ESPERADAS = [
  'Ciclo de vida del software',
  'Ingeniería de requisitos',
  'Metodologías ágiles',
  'Análisis y diseño',
  'Patrones de diseño',
  'Arquitectura de software',
  'Diseño de interfaces',
  'Pruebas de software',
  'Calidad del software',
  'Gestión de configuración',
  'Gestión de proyectos',
  'Mantenimiento',
  'Refactorización',
  'Documentación',
  'DevOps',
  'Costos y estimación',
];

/**
 * Subárea destino de cada sección. Todas son de Ingeniería de software (no hay
 * secciones de sistemas operativos ni de otra subárea); si alguna lo fuera,
 * se indicaría aquí.
 */
const SUBAREA_POR_SECCION: Record<string, string> = Object.fromEntries(
  SECCIONES_ESPERADAS.map((s) => [s, 'ing-software'])
);

/** Preguntas vinculadas a la lección 11 → sección a la que deben apuntar. */
const REVINCULAR: { preguntaId: number; seccion: string }[] = [
  { preguntaId: 645, seccion: 'Documentación' }, // "documentación en los enfoques ágiles"
];

// ── 2. Fusión de Circuitos ──────────────────────────────────────────────────
const DIR_CONTENIDO = path.join(__dirname, 'contenido', 'fase2');

const CIRCUITOS_AUDITADAS: Record<number, number> = { 1: 1873, 4: 6986, 16: 8417, 17: 7318, 35: 7002 };

/** Se reutilizan 3 ids existentes (conservan progreso de lectura) y se borran 2. */
const CIRCUITOS_NUEVAS = [
  { id: 16, titulo: 'Análisis de circuitos: Ohm, Kirchhoff, Thévenin y RC', archivo: 'circuitos-1-analisis.md' },
  { id: 35, titulo: 'Electrónica: diodos, transistores, amplificador operacional y ADC/DAC', archivo: 'circuitos-2-electronica.md' },
  { id: 17, titulo: 'Lógica digital: Boole, Karnaugh, combinacionales y secuenciales', archivo: 'circuitos-3-logica-digital.md' },
];
const CIRCUITOS_A_BORRAR = [1, 4];

// ── 3. Orden de todas las subáreas (de lo básico a lo avanzado) ─────────────
// Un número es un id de lección existente; { seccion } es una lección que
// sale de dividir la 11.
type Ref = number | { seccion: string };
const ORDEN: Record<string, Ref[]> = {
  circuitos: [16, 35, 17],
  arquitectura: [2, 20], // introducción → lección completa
  embebidos: [3, 21], // introducción → microcontroladores
  automatizacion: [22, 33], // conceptos y modelado → caso integrador
  'diseno-redes': [25],
  'admin-redes': [26],
  'seguridad-redes': [12, 13, 9, 10, 14, 34], // conceptos → ataques → cripto → hash → integrador
  'ing-software': [
    { seccion: 'Ciclo de vida del software' },
    { seccion: 'Ingeniería de requisitos' },
    { seccion: 'Metodologías ágiles' },
    { seccion: 'Análisis y diseño' },
    { seccion: 'Arquitectura de software' },
    { seccion: 'Patrones de diseño' },
    { seccion: 'Diseño de interfaces' },
    { seccion: 'Pruebas de software' },
    { seccion: 'Calidad del software' },
    { seccion: 'Gestión de configuración' },
    { seccion: 'Documentación' },
    { seccion: 'DevOps' },
    { seccion: 'Mantenimiento' },
    { seccion: 'Refactorización' },
    { seccion: 'Gestión de proyectos' },
    { seccion: 'Costos y estimación' },
    15, // repaso general (resume todo lo anterior)
  ],
  programacion: [23],
  'datos-algoritmos': [5, 6, 7, 8], // estructuras → complejidad → recursividad → ordenamiento
  'comp-estudio': [27],
  'comp-literario': [28],
  'comp-social': [29],
  'redac-estudio': [31],
  'redac-social': [32],
};

/** Renombrados de lecciones existentes (se verifica el título actual). */
const RENOMBRAR = [
  {
    id: 15,
    tituloActual: 'Ingeniería de software: proceso, requerimientos, diseño, pruebas y calidad',
    tituloNuevo: 'Repaso general de Ingeniería de software',
  },
];

// ────────────────────────────────────────────────────────────────────────────

type Seccion = { titulo: string; contenido: string };

/** Divide por encabezados "# " ignorando los que están dentro de bloques de código. */
function dividirPorH1(texto: string): { preambulo: string; secciones: Seccion[] } {
  const lineas = texto.replace(/\r\n/g, '\n').split('\n');
  const secciones: { titulo: string; lineas: string[] }[] = [];
  const preambulo: string[] = [];
  let enCodigo = false;

  for (const linea of lineas) {
    if (/^\s*```/.test(linea)) enCodigo = !enCodigo;
    const h1 = !enCodigo && /^# (.+)$/.exec(linea);
    if (h1) {
      secciones.push({ titulo: h1[1].trim(), lineas: [] });
    } else if (secciones.length > 0) {
      secciones[secciones.length - 1].lineas.push(linea);
    } else {
      preambulo.push(linea);
    }
  }

  return {
    preambulo: preambulo.join('\n').trim(),
    secciones: secciones.map((s) => ({
      titulo: s.titulo,
      // Quita separadores "---" sueltos al final y espacios sobrantes.
      contenido: s.lineas.join('\n').replace(/(\n\s*---\s*)+$/, '').trim(),
    })),
  };
}

const errores: string[] = [];
function verificar(condicion: boolean, mensaje: string) {
  if (!condicion) errores.push(mensaje);
}

async function main() {
  console.log(APLICAR ? '⚠️  MODO APLICAR\n' : '🔍 MODO VISTA PREVIA (no se escribe nada)\n');

  const todasSubareas = await db.select({ id: subareas.id, slug: subareas.slug }).from(subareas);
  const slugAId = new Map(todasSubareas.map((s) => [s.slug, s.id]));

  const actuales = await db
    .select({ id: lecciones.id, subareaId: lecciones.subareaId, titulo: lecciones.titulo, contenido: lecciones.contenido, orden: lecciones.orden })
    .from(lecciones);
  const leccionPorId = new Map(actuales.map((l) => [l.id, l]));

  // ── 1 ──
  console.log('══ 1. DIVISIÓN DE LA LECCIÓN 11 ══');
  const original = leccionPorId.get(LECCION_A_DIVIDIR.id);
  verificar(Boolean(original), 'La lección 11 no existe');
  verificar(original?.contenido.length === LECCION_A_DIVIDIR.largoAuditado, `La lección 11 cambió de largo (${original?.contenido.length})`);
  const { preambulo, secciones } = dividirPorH1(original?.contenido ?? '');
  verificar(preambulo === '', 'La lección 11 tiene texto antes de la primera sección');
  verificar(
    JSON.stringify(secciones.map((s) => s.titulo)) === JSON.stringify(SECCIONES_ESPERADAS),
    `Las secciones de la lección 11 no son las esperadas: ${secciones.map((s) => s.titulo).join(', ')}`
  );
  const totalSecciones = secciones.reduce((n, s) => n + s.contenido.length, 0);
  const originalNormalizado = (original?.contenido ?? '').replace(/\r\n/g, '\n').length;
  console.log(
    `  ${secciones.length} secciones · original ${originalNormalizado} car. (sin \\r) → ` +
      `${totalSecciones} car. en las nuevas lecciones (la diferencia son los encabezados "# " y separadores "---")`
  );
  for (const s of secciones) {
    verificar(slugAId.has(SUBAREA_POR_SECCION[s.titulo]), `Subárea destino inválida para "${s.titulo}"`);
  }

  const vinculadas11 = await db
    .select({ id: preguntas.id })
    .from(preguntas)
    .where(eq(preguntas.leccionId, LECCION_A_DIVIDIR.id));
  verificar(
    JSON.stringify(vinculadas11.map((p) => p.id).sort()) === JSON.stringify(REVINCULAR.map((r) => r.preguntaId).sort()),
    `Preguntas vinculadas a la lección 11 inesperadas: ${vinculadas11.map((p) => p.id).join(', ')}`
  );
  for (const r of REVINCULAR) console.log(`  Pregunta #${r.preguntaId} se re-vincula a «${r.seccion}»`);

  // ── 2 ──
  console.log('\n══ 2. FUSIÓN DE CIRCUITOS (5 → 3) ══');
  for (const [id, largo] of Object.entries(CIRCUITOS_AUDITADAS)) {
    const l = leccionPorId.get(Number(id));
    verificar(Boolean(l), `Lección ${id} no existe`);
    verificar(l?.contenido.length === largo, `Lección ${id} cambió de largo`);
    verificar(l?.subareaId === slugAId.get('circuitos'), `Lección ${id} ya no está en circuitos`);
  }
  const vinculadasCircuitos = await db
    .select({ id: preguntas.id })
    .from(preguntas)
    .where(inArray(preguntas.leccionId, Object.keys(CIRCUITOS_AUDITADAS).map(Number)));
  verificar(vinculadasCircuitos.length === 0, 'Hay preguntas vinculadas a lecciones de circuitos; revisar a mano');

  const contenidoCircuitos = new Map<number, string>();
  const totalAntes = Object.values(CIRCUITOS_AUDITADAS).reduce((a, b) => a + b, 0);
  let totalDespues = 0;
  for (const n of CIRCUITOS_NUEVAS) {
    const texto = fs.readFileSync(path.join(DIR_CONTENIDO, n.archivo), 'utf-8').trim();
    contenidoCircuitos.set(n.id, texto);
    totalDespues += texto.length;
    const h2 = (texto.match(/^## .+$/gm) ?? []).map((h) => h.slice(3));
    console.log(`  #${n.id} ← ${n.archivo} (${texto.length} car.)\n      «${n.titulo}»\n      secciones: ${h2.join(' · ')}`);
  }
  for (const id of CIRCUITOS_A_BORRAR) console.log(`  ✗ borrar #${id} «${leccionPorId.get(id)?.titulo}»`);
  console.log(`  Texto total: ${totalAntes} car. en 5 lecciones → ${totalDespues} car. en 3 (sin repeticiones)`);

  for (const r of RENOMBRAR) {
    verificar(leccionPorId.get(r.id)?.titulo === r.tituloActual, `La lección ${r.id} ya no se llama «${r.tituloActual}»`);
  }

  // ── 3. Estado final y orden ──
  const borradas = new Set(CIRCUITOS_A_BORRAR);
  const tituloFinal = (id: number) =>
    RENOMBRAR.find((r) => r.id === id)?.tituloNuevo ??
    CIRCUITOS_NUEVAS.find((n) => n.id === id)?.titulo ??
    (id === LECCION_A_DIVIDIR.id ? secciones[0]?.titulo : leccionPorId.get(id)?.titulo) ??
    '?';
  const largoFinal = (id: number) =>
    contenidoCircuitos.get(id)?.length ??
    (id === LECCION_A_DIVIDIR.id ? secciones[0]?.contenido.length : leccionPorId.get(id)?.contenido.length) ??
    0;

  console.log('\n══ 3. LECCIONES RESULTANTES POR SUBÁREA (en su nuevo orden) ══');
  const usadasSecciones = new Set<string>();
  for (const [slug, refs] of Object.entries(ORDEN)) {
    const subareaId = slugAId.get(slug);
    verificar(subareaId !== undefined, `Subárea ${slug} no existe`);

    // Lecciones que quedarán en la subárea: las existentes no borradas + las secciones nuevas.
    const existentes = actuales
      .filter((l) => l.subareaId === subareaId && !borradas.has(l.id))
      .map((l) => l.id);
    const idsEnOrden = refs.filter((r): r is number => typeof r === 'number');
    const seccionesEnOrden = refs.filter((r): r is { seccion: string } => typeof r !== 'number').map((r) => r.seccion);
    seccionesEnOrden.forEach((s) => usadasSecciones.add(s));

    // La 11 se convierte en su primera sección; se referencia por su sección.
    const esperadas = existentes.filter((id) => id !== LECCION_A_DIVIDIR.id).sort((a, b) => a - b);
    verificar(
      JSON.stringify([...idsEnOrden].sort((a, b) => a - b)) === JSON.stringify(esperadas),
      `El orden de ${slug} no cubre exactamente sus lecciones (tiene ${esperadas.join(', ')})`
    );

    console.log(`\n  ${slug}`);
    refs.forEach((ref, i) => {
      if (typeof ref === 'number') {
        const antes = leccionPorId.get(ref);
        const renombrada = RENOMBRAR.some((r) => r.id === ref);
        const accion = CIRCUITOS_NUEVAS.some((n) => n.id === ref)
          ? 'fusionada'
          : antes && antes.orden !== i + 1
            ? `orden ${antes.orden}→${i + 1}${renombrada ? ', renombrada' : ''}`
            : renombrada
              ? 'renombrada'
              : 'sin cambios';
        console.log(`    ${String(i + 1).padStart(2)}. ${tituloFinal(ref)}  (${largoFinal(ref)} car.) [#${ref}, ${accion}]`);
      } else {
        const sec = secciones.find((s) => s.titulo === ref.seccion);
        verificar(Boolean(sec), `Sección «${ref.seccion}» no existe en la lección 11`);
        const marca = ref.seccion === secciones[0]?.titulo ? '#11 actualizada' : 'nueva';
        console.log(`    ${String(i + 1).padStart(2)}. ${ref.seccion}  (${sec?.contenido.length} car.) [${marca}]`);
      }
    });
  }
  verificar(
    usadasSecciones.size === SECCIONES_ESPERADAS.length,
    'No todas las secciones de la lección 11 tienen lugar en el orden'
  );
  const todasLasSubareasCubiertas = todasSubareas.every((s) => s.slug in ORDEN);
  verificar(todasLasSubareasCubiertas, 'Hay subáreas sin orden definido');

  const totalFinal = actuales.length - CIRCUITOS_A_BORRAR.length + (secciones.length - 1);
  console.log(
    `\nResumen: lección 11 → ${secciones.length} lecciones; Circuitos 5 → 3; ` +
      `total de lecciones ${actuales.length} → ${totalFinal}.`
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
    // 1. Lección 11 → primera sección; las demás se insertan.
    const idPorSeccion = new Map<string, number>();
    const [primera, ...resto] = secciones;
    await tx
      .update(lecciones)
      .set({ titulo: primera.titulo, contenido: primera.contenido, subareaId: slugAId.get(SUBAREA_POR_SECCION[primera.titulo])! })
      .where(eq(lecciones.id, LECCION_A_DIVIDIR.id));
    idPorSeccion.set(primera.titulo, LECCION_A_DIVIDIR.id);

    for (const s of resto) {
      const [nueva] = await tx
        .insert(lecciones)
        .values({ subareaId: slugAId.get(SUBAREA_POR_SECCION[s.titulo])!, titulo: s.titulo, contenido: s.contenido, orden: 0 })
        .returning({ id: lecciones.id });
      idPorSeccion.set(s.titulo, nueva.id);
    }
    for (const r of REVINCULAR) {
      await tx.update(preguntas).set({ leccionId: idPorSeccion.get(r.seccion)! }).where(eq(preguntas.id, r.preguntaId));
    }

    // 2. Circuitos.
    for (const n of CIRCUITOS_NUEVAS) {
      await tx.update(lecciones).set({ titulo: n.titulo, contenido: contenidoCircuitos.get(n.id)! }).where(eq(lecciones.id, n.id));
    }
    await tx.delete(lecciones).where(inArray(lecciones.id, CIRCUITOS_A_BORRAR));

    for (const r of RENOMBRAR) {
      await tx.update(lecciones).set({ titulo: r.tituloNuevo }).where(eq(lecciones.id, r.id));
    }

    // 3. Orden.
    for (const refs of Object.values(ORDEN)) {
      for (const [i, ref] of refs.entries()) {
        const id = typeof ref === 'number' ? ref : idPorSeccion.get(ref.seccion)!;
        await tx.update(lecciones).set({ orden: i + 1 }).where(eq(lecciones.id, id));
      }
    }
  });

  console.log('\n✅ Fase 2 aplicada.');
  process.exit(0);
}

main().catch((err) => {
  console.error('❌ Error:', err);
  process.exit(1);
});
