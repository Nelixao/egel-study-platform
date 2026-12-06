'use client';

import { useSyncExternalStore } from 'react';
import { Moon, Sun } from 'lucide-react';
import { CLAVE_TEMA, type Tema } from '@/lib/tema';

function suscribir(alCambiar: () => void) {
  const observador = new MutationObserver(alCambiar);
  observador.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class'],
  });
  return () => observador.disconnect();
}

const temaActual = (): Tema =>
  document.documentElement.classList.contains('dark') ? 'oscuro' : 'claro';

/** Botón que alterna entre tema claro y oscuro y recuerda la elección. */
export default function ThemeToggle({ className = '' }: { className?: string }) {
  // En el servidor no se conoce el tema; se asume claro y se corrige al hidratar.
  const tema = useSyncExternalStore<Tema>(suscribir, temaActual, () => 'claro');
  const siguiente: Tema = tema === 'oscuro' ? 'claro' : 'oscuro';

  function alternar() {
    document.documentElement.classList.toggle('dark', siguiente === 'oscuro');
    try {
      window.localStorage.setItem(CLAVE_TEMA, siguiente);
    } catch {
      // Sin almacenamiento disponible: el cambio dura solo esta visita.
    }
  }

  const etiqueta = siguiente === 'oscuro' ? 'Activar modo oscuro' : 'Activar modo claro';

  return (
    <button
      type="button"
      onClick={alternar}
      aria-label={etiqueta}
      title={etiqueta}
      className={`grid h-10 w-10 place-items-center rounded-card text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${className}`}
    >
      {tema === 'oscuro' ? (
        <Sun aria-hidden="true" className="h-5 w-5" strokeWidth={1.75} />
      ) : (
        <Moon aria-hidden="true" className="h-5 w-5" strokeWidth={1.75} />
      )}
    </button>
  );
}
