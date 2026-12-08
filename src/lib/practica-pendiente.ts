export function guardarPracticaPendiente(
  subareas: number[],
  iniciar = true,
  /** Si se indica, practica solo estas preguntas (p. ej. las de un tema) */
  preguntas?: number[]
): void {
  try {
    window.localStorage.setItem(
      'practica-pendiente',
      JSON.stringify(preguntas ? { subareas, iniciar, preguntas } : { subareas, iniciar })
    );
  } catch {
    // Si localStorage no está disponible o está lleno, el simulador
    // arrancará sin preselección en lugar de lanzar una excepción.
  }
}
