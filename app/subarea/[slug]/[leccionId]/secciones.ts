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

export type Seccion = {
  /** id del elemento <section> (y clave para guardar progreso) */
  id: string;
  /** Texto del ## sin formato; null para la introducción */
  titulo: string | null;
  /** Markdown de la sección, incluido su encabezado ## */
  markdown: string;
};

/** Quita el formato inline de markdown: **, _, `, $, enlaces. */
export function textoSinFormato(markdown: string): string {
  return markdown
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\$([^$]*)\$/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function idDeTitulo(titulo: string): string {
  const base = normalizarTexto(titulo).replace(/\s+/g, '-').slice(0, 60);
  return `seccion-${base || 'sin-titulo'}`;
}

/**
 * Divide la lección por sus encabezados ##. El texto anterior al primer ##
 * forma una sección de introducción sin título. Ignora los ## que estén
 * dentro de bloques de código o de fórmulas.
 */
export function dividirEnSecciones(markdown: string): Seccion[] {
  const secciones: { titulo: string | null; lineas: string[] }[] = [
    { titulo: null, lineas: [] },
  ];
  let cerca: string | null = null; // delimitador del bloque de código abierto
  let enFormula = false;

  for (const linea of markdown.split(/\r?\n/)) {
    const recortada = linea.trim();
    const marcaCodigo = /^(`{3,}|~{3,})/.exec(recortada);

    if (cerca) {
      if (marcaCodigo && recortada.startsWith(cerca)) cerca = null;
    } else if (marcaCodigo) {
      cerca = marcaCodigo[1];
    } else if (recortada === '$$') {
      enFormula = !enFormula;
    } else if (!enFormula) {
      const encabezado = /^##[ \t]+(.+?)[ \t]*#*[ \t]*$/.exec(linea);
      if (encabezado) {
        secciones.push({ titulo: textoSinFormato(encabezado[1]), lineas: [linea] });
        continue;
      }
    }
    secciones[secciones.length - 1].lineas.push(linea);
  }

  const usados = new Map<string, number>();
  return secciones
    .map(({ titulo, lineas }) => ({ titulo, markdown: lineas.join('\n').trim() }))
    .filter(({ titulo, markdown }) => titulo !== null || markdown.length > 0)
    .map(({ titulo, markdown }) => {
      let id = titulo === null ? 'seccion-introduccion' : idDeTitulo(titulo);
      const repeticiones = usados.get(id) ?? 0;
      usados.set(id, repeticiones + 1);
      if (repeticiones > 0) id = `${id}-${repeticiones + 1}`;
      return { id, titulo, markdown };
    });
}

/** Nombre para mostrar en el índice. */
export function nombreDeSeccion(seccion: Seccion): string {
  return seccion.titulo ?? 'Introducción';
}

export type PuntoResumen = {
  /** Markdown del frente: solo lo que va en negritas */
  frente: string;
  /** Markdown del punto completo */
  completo: string;
};

export type ResumenInteractivo = {
  /** Markdown antes de la lista (incluye el encabezado ##) */
  antes: string;
  puntos: PuntoResumen[];
  /** Markdown después de la lista */
  despues: string;
};

/** ¿El título de la sección empieza con "Resumen"? (admite "6. Resumen…") */
export function esTituloResumen(titulo: string | null): boolean {
  return titulo !== null && /^(\d+[.)]\s*)?resumen\b/i.test(titulo.trim());
}

const SEPARADORES_FRENTE = [' = ', ' → ', ': ', '; ', ' ('];

/**
 * Frente de la tarjeta: el texto en negritas del punto. Si todo el punto
 * está en negritas, usa solo la primera parte (hasta "=", "→", ":", ";" o
 * "(") para que al voltear haya algo más que leer.
 */
function frenteDePunto(punto: string): string {
  const negritas = [...punto.matchAll(/\*\*(.+?)\*\*|__(.+?)__/g)].map(
    (coincidencia) => (coincidencia[1] ?? coincidencia[2]).trim()
  );
  if (negritas.length === 0) {
    const primeraFrase = /^(.+?[.:;])(\s|$)/.exec(punto)?.[1] ?? punto;
    return primeraFrase.replace(/[:;]$/, '');
  }
  const frente = negritas.join(' … ').replace(/:$/, '');
  if (normalizarTexto(frente) !== normalizarTexto(punto)) return frente;

  const cortes = SEPARADORES_FRENTE.map((separador) => frente.indexOf(separador)).filter(
    (indice) => indice >= 3
  );
  if (cortes.length === 0) return frente;
  return `${frente.slice(0, Math.min(...cortes)).trim()}…`;
}

/**
 * Separa la primera lista numerada de una sección de resumen en puntos.
 * Devuelve null si la sección no tiene lista numerada.
 */
export function extraerResumen(markdown: string): ResumenInteractivo | null {
  const lineas = markdown.split(/\r?\n/);
  const inicioPunto = /^\s{0,3}\d+[.)]\s+(.*)$/;
  const primera = lineas.findIndex((linea) => inicioPunto.test(linea));
  if (primera < 0) return null;

  const puntos: string[] = [];
  let fin = primera;
  for (let i = primera; i < lineas.length; i++) {
    const linea = lineas[i];
    const coincidencia = inicioPunto.exec(linea);
    if (coincidencia) {
      puntos.push(coincidencia[1]);
      fin = i + 1;
      continue;
    }
    if (linea.trim() === '') {
      // Una línea en blanco solo continúa la lista si sigue otro punto o una
      // línea con sangría.
      const siguiente = lineas.slice(i + 1).find((l) => l.trim() !== '');
      if (siguiente && (inicioPunto.test(siguiente) || /^\s{2,}\S/.test(siguiente))) continue;
      break;
    }
    if (/^\s{2,}\S/.test(linea) || !/^\s*([-*+>#|]|\d+[.)])/.test(linea)) {
      // Continuación del punto anterior (con o sin sangría).
      puntos[puntos.length - 1] += ` ${linea.trim()}`;
      fin = i + 1;
      continue;
    }
    break;
  }

  return {
    antes: lineas.slice(0, primera).join('\n').trim(),
    puntos: puntos.map((punto) => ({
      frente: frenteDePunto(punto.trim()),
      completo: punto.trim(),
    })),
    despues: lineas.slice(fin).join('\n').trim(),
  };
}
