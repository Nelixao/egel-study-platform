/**
 * Resultados de las sesiones de práctica: calificación, nivel estimado,
 * historial en localStorage y valoración con reglas.
 */

export type ModoSesion = 'practica' | 'examen' | 'repaso' | 'repaso-espaciado';

export const NOMBRE_MODO: Record<ModoSesion, string> = {
  practica: 'modo práctica',
  examen: 'simulacro de examen',
  repaso: 'repaso de errores',
  'repaso-espaciado': 'repaso espaciado',
};

export type PreguntaResultado = {
  id: number;
  enunciado: string;
  opcionA: string;
  opcionB: string;
  opcionC: string;
  respuestaCorrecta: string;
  leccionId: number | null;
  subareaSlug: string;
  subareaNombre: string;
  /** Reactivos de la subárea en el examen */
  subareaPeso: number | null;
};

export type DesgloseSubarea = {
  slug: string;
  nombre: string;
  peso: number | null;
  correctas: number;
  total: number;
  porcentaje: number;
};

export type ResultadoGuardado = {
  /** Identificador de la sesión: evita guardar dos veces el mismo resultado */
  id: string;
  fecha: string;
  modo: ModoSesion;
  /** Slugs de las subáreas incluidas, ordenados */
  subareas: string[];
  correctas: number;
  total: number;
  porcentaje: number;
};

export type Nivel = {
  nombre: 'Aún no satisfactorio' | 'Satisfactorio' | 'Sobresaliente';
  tono: 'danger' | 'warning' | 'success';
};

/** Calificación sobre 10 con un decimal. */
export function calificacionDe(correctas: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((correctas / total) * 100) / 10;
}

export function porcentajeDe(correctas: number, total: number): number {
  return total === 0 ? 0 : Math.round((correctas / total) * 100);
}

/** Nivel estimado de referencia (el Ceneval no publica los cortes exactos). */
export function nivelDe(porcentaje: number): Nivel {
  if (porcentaje >= 80) return { nombre: 'Sobresaliente', tono: 'success' };
  if (porcentaje >= 60) return { nombre: 'Satisfactorio', tono: 'warning' };
  return { nombre: 'Aún no satisfactorio', tono: 'danger' };
}

/** Aciertos por subárea, de la más débil a la más fuerte. */
export function desglosePorSubarea(
  preguntas: PreguntaResultado[],
  respuestas: Record<number, string>
): DesgloseSubarea[] {
  const porSlug = new Map<string, DesgloseSubarea>();
  for (const pregunta of preguntas) {
    const fila = porSlug.get(pregunta.subareaSlug) ?? {
      slug: pregunta.subareaSlug,
      nombre: pregunta.subareaNombre,
      peso: pregunta.subareaPeso,
      correctas: 0,
      total: 0,
      porcentaje: 0,
    };
    fila.total += 1;
    if (respuestas[pregunta.id] === pregunta.respuestaCorrecta) fila.correctas += 1;
    porSlug.set(pregunta.subareaSlug, fila);
  }
  return [...porSlug.values()]
    .map((fila) => ({ ...fila, porcentaje: porcentajeDe(fila.correctas, fila.total) }))
    .sort(
      (a, b) =>
        a.porcentaje - b.porcentaje ||
        (b.peso ?? 0) - (a.peso ?? 0) ||
        a.nombre.localeCompare(b.nombre, 'es')
    );
}

// ── Historial ──────────────────────────────────────────────────────────────

const CLAVE_HISTORIAL = 'egel-study-platform:historial-resultados';
const MAXIMO_HISTORIAL = 200;

export function leerHistorial(): ResultadoGuardado[] {
  try {
    const datos: unknown = JSON.parse(
      window.localStorage.getItem(CLAVE_HISTORIAL) ?? '[]'
    );
    if (!Array.isArray(datos)) return [];
    return datos.filter(
      (item): item is ResultadoGuardado =>
        item &&
        typeof item.id === 'string' &&
        typeof item.fecha === 'string' &&
        typeof item.porcentaje === 'number' &&
        Array.isArray(item.subareas)
    );
  } catch {
    return [];
  }
}

/** Guarda el resultado si no estaba ya (mismo id de sesión). */
export function guardarResultado(resultado: ResultadoGuardado): boolean {
  try {
    const historial = leerHistorial();
    if (historial.some((item) => item.id === resultado.id)) return true;
    historial.push(resultado);
    window.localStorage.setItem(
      CLAVE_HISTORIAL,
      JSON.stringify(historial.slice(-MAXIMO_HISTORIAL))
    );
    return true;
  } catch {
    return false;
  }
}

export type Comparacion = {
  anterior: ResultadoGuardado;
  /** Diferencia en puntos porcentuales (positiva si mejoró) */
  diferencia: number;
  /** Con qué se compara: la subárea o el modo */
  criterio: string;
};

/**
 * Intento anterior comparable: si la sesión es de una sola subárea, el último
 * intento de esa misma subárea (en cualquier modo); si no, el último intento
 * en el mismo modo.
 */
export function compararConAnterior(
  historial: ResultadoGuardado[],
  actual: ResultadoGuardado,
  nombreSubarea?: string
): Comparacion | null {
  const previos = historial.filter(
    (item) => item.id !== actual.id && item.fecha < actual.fecha
  );
  const unaSubarea = actual.subareas.length === 1 ? actual.subareas[0] : null;
  const candidatos = unaSubarea
    ? previos.filter(
        (item) => item.subareas.length === 1 && item.subareas[0] === unaSubarea
      )
    : previos.filter((item) => item.modo === actual.modo);
  const anterior = candidatos.at(-1);
  if (!anterior) return null;
  return {
    anterior,
    diferencia: actual.porcentaje - anterior.porcentaje,
    criterio: unaSubarea ? (nombreSubarea ?? unaSubarea) : NOMBRE_MODO[actual.modo],
  };
}

// ── Valoración ─────────────────────────────────────────────────────────────

export type MensajeValoracion = {
  tono: 'success' | 'warning' | 'danger' | 'neutral';
  texto: string;
};

/** Subáreas con peso alto (14 o más reactivos) por debajo de 60%. */
export const PESO_ALTO = 14;

/**
 * Mensaje de valoración generado con reglas:
 * felicita por encima del 80%, pide repasar primero las subáreas de peso
 * alto por debajo del 60% y reconoce la mejora frente al intento anterior.
 */
export function generarValoracion({
  porcentaje,
  desglose,
  comparacion,
}: {
  porcentaje: number;
  desglose: DesgloseSubarea[];
  comparacion: Comparacion | null;
}): MensajeValoracion[] {
  const mensajes: MensajeValoracion[] = [];

  if (porcentaje >= 80) {
    mensajes.push({
      tono: 'success',
      texto: `¡Felicidades! Con ${porcentaje}% de aciertos estás en el rango sobresaliente. Mantén el ritmo repasando las preguntas que fallaste.`,
    });
  }

  const debilesPesadas = desglose
    .filter((fila) => (fila.peso ?? 0) >= PESO_ALTO && fila.porcentaje < 60)
    .sort((a, b) => (b.peso ?? 0) - (a.peso ?? 0) || a.porcentaje - b.porcentaje);
  for (const fila of debilesPesadas) {
    mensajes.push({
      tono: 'danger',
      texto: `Repasa primero ${fila.nombre}: vale ${fila.peso} reactivos en el examen y obtuviste ${fila.porcentaje}% (${fila.correctas} de ${fila.total}).`,
    });
  }

  if (comparacion && comparacion.diferencia > 0) {
    mensajes.push({
      tono: 'success',
      texto: `Mejoraste ${comparacion.diferencia} ${
        comparacion.diferencia === 1 ? 'punto' : 'puntos'
      } respecto a tu intento anterior en ${comparacion.criterio}. ¡Tu práctica está dando resultados!`,
    });
  }

  if (mensajes.length === 0) {
    mensajes.push(
      porcentaje >= 60
        ? {
            tono: 'warning',
            texto: `Vas bien: ${porcentaje}% está en el rango satisfactorio. Revisa las preguntas falladas para acercarte al 80%.`,
          }
        : {
            tono: 'neutral',
            texto: `Obtuviste ${porcentaje}%. Empieza por la subárea más débil del desglose y vuelve a intentar las preguntas falladas.`,
          }
    );
  }

  return mensajes;
}
