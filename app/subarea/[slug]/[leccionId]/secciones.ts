/**
 * Utilidades puras para preparar el markdown de una lección antes de
 * mostrarlo en el lector.
 */

/** Minúsculas, sin acentos ni signos: para comparar títulos. */
export function normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase('es')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/**
 * Si el contenido empieza con un encabezado `# …` igual al título de la
 * lección, lo quita para que el título no salga duplicado.
 */
export function quitarTituloDuplicado(contenido: string, titulo: string): string {
  const coincidencia = /^\s*#[ \t]+(.+?)[ \t]*#*[ \t]*(?:\r?\n|$)/.exec(contenido);
  if (!coincidencia) return contenido;
  if (normalizarTexto(coincidencia[1]) !== normalizarTexto(titulo)) return contenido;
  return contenido.slice(coincidencia[0].length).replace(/^\s*\n/, '');
}
