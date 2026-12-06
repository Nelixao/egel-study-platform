/**
 * Preferencias del lector guardadas en localStorage. Todas las funciones
 * toleran que el almacenamiento no esté disponible (modo privado, bloqueo).
 */

import type { EstadoSeccion } from './IndiceLeccion';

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

/** Autoevaluación por sección: id de sección → entendida | repasar. */
export type Autoevaluacion = Record<string, EstadoSeccion>;

const claveAutoevaluacion = (leccionId: number) => `${PREFIJO}:autoevaluacion:${leccionId}`;

export function leerAutoevaluacion(leccionId: number): Autoevaluacion {
  try {
    const datos: unknown = JSON.parse(leer(claveAutoevaluacion(leccionId)) ?? '{}');
    if (!datos || typeof datos !== 'object') return {};
    return Object.fromEntries(
      Object.entries(datos).filter(
        (par): par is [string, EstadoSeccion] =>
          par[1] === 'entendida' || par[1] === 'repasar'
      )
    );
  } catch {
    return {};
  }
}

export function guardarAutoevaluacion(
  leccionId: number,
  autoevaluacion: Autoevaluacion
): boolean {
  return escribir(claveAutoevaluacion(leccionId), JSON.stringify(autoevaluacion));
}
