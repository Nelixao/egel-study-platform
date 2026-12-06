export function guardarPracticaPendiente(
  subareas: number[],
  iniciar = true
): void {
  try {
    window.localStorage.setItem(
      'practica-pendiente',
      JSON.stringify({ subareas, iniciar })
    );
  } catch {
    // Si localStorage no está disponible o está lleno, el simulador
    // arrancará sin preselección en lugar de lanzar una excepción.
  }
}
