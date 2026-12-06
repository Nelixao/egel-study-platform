/**
 * Preferencias del lector guardadas en localStorage. Todas las funciones
 * toleran que el almacenamiento no esté disponible (modo privado, bloqueo).
 */

export type ModoLector = 'completa' | 'pasos';

const PREFIJO = 'egel-study-platform:lector';
const CLAVE_MODO = `${PREFIJO}:modo`;
const claveSeccion = (leccionId: number) => `${PREFIJO}:seccion:${leccionId}`;

function leer(clave: string): string | null {
  try {
    return window.localStorage.getItem(clave);
  } catch {
    return null;
  }
}

function escribir(clave: string, valor: string): boolean {
  try {
    window.localStorage.setItem(clave, valor);
    return true;
  } catch {
    return false;
  }
}

export function leerModoLector(): ModoLector {
  return leer(CLAVE_MODO) === 'pasos' ? 'pasos' : 'completa';
}

export function guardarModoLector(modo: ModoLector): boolean {
  return escribir(CLAVE_MODO, modo);
}

/** id de la última sección vista de una lección. */
export function leerUltimaSeccion(leccionId: number): string | null {
  return leer(claveSeccion(leccionId));
}

export function guardarUltimaSeccion(leccionId: number, seccionId: string): boolean {
  return escribir(claveSeccion(leccionId), seccionId);
}
