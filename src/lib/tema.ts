/** Preferencia de tema guardada en este navegador. */
export const CLAVE_TEMA = 'egel-study-platform:tema';

export type Tema = 'claro' | 'oscuro';

/**
 * Script que corre en <head> antes de pintar la página: aplica la clase
 * .dark según la preferencia guardada o, si no hay, la del sistema.
 * Evita el parpadeo de tema claro → oscuro al cargar.
 */
export const SCRIPT_TEMA = `(function(){try{var t=localStorage.getItem('${CLAVE_TEMA}');var d=t?t==='oscuro':window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;
