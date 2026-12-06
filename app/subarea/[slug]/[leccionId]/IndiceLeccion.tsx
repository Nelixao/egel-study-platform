'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, ListTree } from 'lucide-react';

export type EstadoSeccion = 'entendida' | 'repasar';

export type EntradaIndice = {
  id: string;
  nombre: string;
};

function ListaIndice({
  entradas,
  activa,
  estados,
  onIr,
}: {
  entradas: EntradaIndice[];
  activa: string | null;
  estados: Record<string, EstadoSeccion>;
  onIr: (id: string) => void;
}) {
  return (
    <ol className="space-y-0.5">
      {entradas.map((entrada) => {
        const esActiva = entrada.id === activa;
        const estado = estados[entrada.id];
        return (
          <li key={entrada.id}>
            <a
              href={`#${entrada.id}`}
              onClick={(evento) => {
                evento.preventDefault();
                onIr(entrada.id);
              }}
              aria-current={esActiva ? 'location' : undefined}
              className={`indice-enlace ${esActiva ? 'indice-enlace-activo' : ''}`}
            >
              <span className="min-w-0 flex-1">{entrada.nombre}</span>
              {estado && (
                <span
                  className={`shrink-0 font-bold ${
                    estado === 'entendida' ? 'text-success' : 'text-danger'
                  }`}
                >
                  <span aria-hidden="true">{estado === 'entendida' ? '✓' : '✗'}</span>
                  <span className="sr-only">
                    {estado === 'entendida' ? ' (entendida)' : ' (por repasar)'}
                  </span>
                </span>
              )}
            </a>
          </li>
        );
      })}
    </ol>
  );
}

/** Índice lateral fijo para pantallas de 1280px o más. */
export function IndiceLateral(props: {
  entradas: EntradaIndice[];
  activa: string | null;
  estados: Record<string, EstadoSeccion>;
  onIr: (id: string) => void;
  className?: string;
}) {
  const { className = '', ...resto } = props;
  return (
    <nav aria-label="Secciones de la lección" className={className}>
      <p className="eyebrow mb-3 px-3">En esta lección</p>
      <ListaIndice {...resto} />
    </nav>
  );
}

/** Índice como botón desplegable para celular y tablet. */
export function IndiceDesplegable({
  entradas,
  activa,
  estados,
  onIr,
  className = '',
}: {
  entradas: EntradaIndice[];
  activa: string | null;
  estados: Record<string, EstadoSeccion>;
  onIr: (id: string) => void;
  className?: string;
}) {
  const [abierto, setAbierto] = useState(false);
  const contenedorRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const nombreActiva = entradas.find((entrada) => entrada.id === activa)?.nombre;

  useEffect(() => {
    if (!abierto) return;
    function cerrarFuera(evento: PointerEvent) {
      if (!contenedorRef.current?.contains(evento.target as Node)) setAbierto(false);
    }
    function cerrarConEscape(evento: KeyboardEvent) {
      if (evento.key === 'Escape') setAbierto(false);
    }
    document.addEventListener('pointerdown', cerrarFuera);
    document.addEventListener('keydown', cerrarConEscape);
    return () => {
      document.removeEventListener('pointerdown', cerrarFuera);
      document.removeEventListener('keydown', cerrarConEscape);
    };
  }, [abierto]);

  return (
    <div ref={contenedorRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setAbierto((valor) => !valor)}
        aria-expanded={abierto}
        aria-controls={panelId}
        className="btn btn-secondary w-full justify-between px-3 text-sm"
      >
        <span className="flex min-w-0 items-center gap-2">
          <ListTree aria-hidden="true" className="h-4 w-4 shrink-0 text-ink-muted" />
          <span className="truncate">
            <span className="text-ink-muted">Índice</span>
            {nombreActiva && <span className="font-semibold"> · {nombreActiva}</span>}
          </span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`h-4 w-4 shrink-0 text-ink-muted transition-transform ${
            abierto ? 'rotate-180' : ''
          }`}
        />
      </button>
      {abierto && (
        <nav
          id={panelId}
          aria-label="Secciones de la lección"
          className="card absolute inset-x-0 top-full z-50 mt-2 max-h-[60vh] overflow-y-auto p-2"
        >
          <ListaIndice
            entradas={entradas}
            activa={activa}
            estados={estados}
            onIr={(id) => {
              setAbierto(false);
              onIr(id);
            }}
          />
        </nav>
      )}
    </div>
  );
}
