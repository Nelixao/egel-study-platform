import { raices } from '@/components/leccion/secciones';
import type { TemaTemario } from './temario';

/**
 * Tema de la subárea con el que más coincide una pregunta (enunciado +
 * explicación). Las palabras clave del nombre del tema pesan doble y las de
 * sus subtemas sirven de desempate. Devuelve null si no coincide con ninguno.
 * Es una aproximación por palabras clave: cada pregunta cuenta para un solo tema.
 */
export function temaDePregunta(temas: TemaTemario[], texto: string): string | null {
  const claves = new Set(raices(texto));
  if (claves.size === 0) return null;
  const coincidencias = (fragmento: string) =>
    new Set(raices(fragmento).filter((raiz) => claves.has(raiz))).size;

  let mejor: string | null = null;
  let mejorPuntaje = 0;
  for (const tema of temas) {
    const puntaje = coincidencias(tema.nombre) * 2 + coincidencias(tema.subtemas);
    if (puntaje > mejorPuntaje) {
      mejor = tema.id;
      mejorPuntaje = puntaje;
    }
  }
  return mejor;
}
