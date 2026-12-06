/**
 * Color de cada área del examen, solo para estilos.
 * Las clases se escriben completas para que Tailwind las detecte.
 */
export type AreaEstilo = {
  /** Texto en el color del área */
  texto: string;
  /** Fondo suave del área */
  fondoSuave: string;
  /** Fondo sólido del área (puntos, barras) */
  fondo: string;
  /** Borde en el color del área */
  borde: string;
};

const HARDWARE: AreaEstilo = {
  texto: 'text-area-hardware',
  fondoSuave: 'bg-area-hardware-soft',
  fondo: 'bg-area-hardware',
  borde: 'border-area-hardware',
};

const REDES: AreaEstilo = {
  texto: 'text-area-redes',
  fondoSuave: 'bg-area-redes-soft',
  fondo: 'bg-area-redes',
  borde: 'border-area-redes',
};

const SOFTWARE: AreaEstilo = {
  texto: 'text-area-software',
  fondoSuave: 'bg-area-software-soft',
  fondo: 'bg-area-software',
  borde: 'border-area-software',
};

const LENGUAJE: AreaEstilo = {
  texto: 'text-area-lenguaje',
  fondoSuave: 'bg-area-lenguaje-soft',
  fondo: 'bg-area-lenguaje',
  borde: 'border-area-lenguaje',
};

/** Estilo neutro (acento) cuando no se conoce el área. */
const NEUTRO: AreaEstilo = {
  texto: 'text-accent',
  fondoSuave: 'bg-accent-soft',
  fondo: 'bg-accent',
  borde: 'border-accent',
};

const POR_AREA: Record<string, AreaEstilo> = {
  hardware: HARDWARE,
  redes: REDES,
  software: SOFTWARE,
  'comprension-lectora': LENGUAJE,
  'redaccion-indirecta': LENGUAJE,
};

const POR_SUBAREA: Record<string, AreaEstilo> = {
  circuitos: HARDWARE,
  arquitectura: HARDWARE,
  embebidos: HARDWARE,
  automatizacion: HARDWARE,
  'diseno-redes': REDES,
  'admin-redes': REDES,
  'seguridad-redes': REDES,
  'ing-software': SOFTWARE,
  programacion: SOFTWARE,
  'datos-algoritmos': SOFTWARE,
  'comp-estudio': LENGUAJE,
  'comp-literario': LENGUAJE,
  'comp-social': LENGUAJE,
  'redac-estudio': LENGUAJE,
  'redac-social': LENGUAJE,
};

export function estiloDeArea(slugArea?: string | null): AreaEstilo {
  return (slugArea && POR_AREA[slugArea]) || NEUTRO;
}

export function estiloDeSubarea(slugSubarea?: string | null): AreaEstilo {
  return (slugSubarea && POR_SUBAREA[slugSubarea]) || NEUTRO;
}
