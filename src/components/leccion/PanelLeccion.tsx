'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { obtenerLeccionPanel, type LeccionPanel } from '@/app/actions/leccion-panel';
import { estiloDeSubarea } from '@/lib/area-estilo';
import { ContenidoSeccion } from './ContenidoLeccion';
import {
  dividirEnSecciones,
  quitarTituloDuplicado,
  seccionMasRelacionada,
} from './secciones';

/** Qué lección abrir: la de la pregunta o, si no tiene, una sugerida de su subárea. */
export type SolicitudLeccion = {
  leccionId: number | null;
  subareaSlug: string | null;
  /** Enunciado de la pregunta: sirve para buscar la sección relacionada */
  texto: string;
};

type Estado =
  | { tipo: 'cargando' }
  | { tipo: 'error' }
  | { tipo: 'listo'; leccion: LeccionPanel };

// Lecciones ya pedidas en esta visita: reabrir el panel es instantáneo.
const cache = new Map<string, Promise<LeccionPanel | null>>();

function claveDe(solicitud: SolicitudLeccion) {
  return solicitud.leccionId
    ? `leccion:${solicitud.leccionId}`
    : `subarea:${solicitud.subareaSlug}:${solicitud.texto}`;
}

function cargar(solicitud: SolicitudLeccion) {
  const clave = claveDe(solicitud);
  let promesa = cache.get(clave);
  if (!promesa) {
    promesa = obtenerLeccionPanel(solicitud).catch(() => {
      cache.delete(clave);
      return null;
    });
    cache.set(clave, promesa);
  }
  return promesa;
}

const SELECTOR_ENFOCABLES =
  'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Panel lateral que muestra una lección encima de la pregunta, sin salir de
 * la sesión. Se cierra con el botón, con Esc o tocando fuera.
 */
export default function PanelLeccion({
  solicitud,
  onClose,
}: {
  solicitud: SolicitudLeccion;
  onClose: () => void;
}) {
  const [estado, setEstado] = useState<Estado>({ tipo: 'cargando' });
  const panelRef = useRef<HTMLDivElement>(null);
  const cuerpoRef = useRef<HTMLDivElement>(null);
  const cerrarRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  // Carga la lección.
  useEffect(() => {
    let activo = true;
    cargar(solicitud).then((leccion) => {
      if (!activo) return;
      setEstado(leccion ? { tipo: 'listo', leccion } : { tipo: 'error' });
    });
    return () => {
      activo = false;
    };
  }, [solicitud]);

  // Bloquea el scroll de la página, enfoca el panel y devuelve el foco al cerrar.
  useEffect(() => {
    const enfocadoAntes = document.activeElement as HTMLElement | null;
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    cerrarRef.current?.focus();

    function alPulsarTecla(evento: KeyboardEvent) {
      if (evento.key === 'Escape') {
        evento.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (evento.key !== 'Tab' || !panelRef.current) return;
      // Mantiene el foco dentro del panel.
      const enfocables = [
        ...panelRef.current.querySelectorAll<HTMLElement>(SELECTOR_ENFOCABLES),
      ].filter((elemento) => elemento.offsetParent !== null);
      if (enfocables.length === 0) return;
      const primero = enfocables[0];
      const ultimo = enfocables[enfocables.length - 1];
      if (evento.shiftKey && document.activeElement === primero) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primero.focus();
      }
    }

    // En captura, para que Esc no cierre también el modo enfoque de abajo.
    window.addEventListener('keydown', alPulsarTecla, true);
    return () => {
      window.removeEventListener('keydown', alPulsarTecla, true);
      document.body.style.overflow = overflowAnterior;
      enfocadoAntes?.focus({ preventScroll: true });
    };
  }, []);

  const leccion = estado.tipo === 'listo' ? estado.leccion : null;
  const secciones = useMemo(
    () => (leccion ? dividirEnSecciones(quitarTituloDuplicado(leccion.contenido, leccion.titulo)) : []),
    [leccion]
  );
  const relacionada = useMemo(
    () => seccionMasRelacionada(secciones, solicitud.texto),
    [secciones, solicitud.texto]
  );

  // Lleva el panel a la sección relacionada con la pregunta.
  useEffect(() => {
    if (!relacionada || !cuerpoRef.current) return;
    const destino = cuerpoRef.current.querySelector<HTMLElement>(
      `[data-seccion="${relacionada.id}"]`
    );
    if (!destino) return;
    const frame = window.requestAnimationFrame(() => {
      const cuerpo = cuerpoRef.current;
      if (!cuerpo) return;
      const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      cuerpo.scrollTo({
        top: destino.offsetTop - 16,
        behavior: reducido ? 'auto' : 'smooth',
      });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [relacionada]);

  const estiloArea = estiloDeSubarea(leccion?.subareaSlug ?? solicitud.subareaSlug);

  return (
    <div className="fixed inset-0 z-[130]" role="presentation">
      <div
        className="panel-leccion-fondo absolute inset-0 bg-overlay"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="panel-leccion-titulo"
        className={`panel-leccion absolute inset-y-0 right-0 flex w-full flex-col border-l border-line bg-canvas md:w-[600px] ${estiloArea.tema}`}
      >
        <header className="flex items-start gap-3 border-b border-line bg-surface px-5 py-4">
          <div className="min-w-0 flex-1">
            <p className={`eyebrow ${estiloArea.texto}`}>
              {leccion?.subareaNombre ?? 'Lección'}
              {leccion?.sugerida && (
                <span className="ml-2 rounded-md bg-surface-muted px-1.5 py-0.5 normal-case tracking-normal text-ink-muted">
                  Lección sugerida
                </span>
              )}
            </p>
            <h2
              id="panel-leccion-titulo"
              className="mt-1 text-lg font-semibold leading-snug text-ink"
            >
              {leccion?.titulo ??
                (estado.tipo === 'error' ? 'Lección no disponible' : 'Cargando lección…')}
            </h2>
          </div>
          <button
            ref={cerrarRef}
            type="button"
            onClick={onClose}
            className="btn btn-ghost -mr-2 -mt-1 shrink-0 px-2.5"
            aria-label="Cerrar la lección y volver a la pregunta"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </header>

        <div ref={cuerpoRef} className="relative flex-1 overflow-y-auto overscroll-contain px-5 py-6 sm:px-7">
          {estado.tipo === 'cargando' && (
            <div className="space-y-3" role="status">
              <span className="sr-only">Cargando lección…</span>
              {[80, 95, 70, 90, 60].map((ancho, indice) => (
                <div
                  key={indice}
                  className="h-4 animate-pulse rounded bg-surface-muted"
                  style={{ width: `${ancho}%` }}
                />
              ))}
            </div>
          )}
          {estado.tipo === 'error' && (
            <p role="alert" className="text-sm text-ink-muted">
              No pudimos cargar la lección. Revisa tu conexión e inténtalo de nuevo.
            </p>
          )}
          {leccion && (
            <>
              {relacionada && (
                <p className="mb-4 text-sm text-ink-muted">
                  Te llevamos a la sección más relacionada con la pregunta:{' '}
                  <strong className="font-semibold text-ink">{relacionada.titulo}</strong>
                </p>
              )}
              <div className="prose lectura">
                {secciones.map((seccion) => (
                  <section
                    key={seccion.id}
                    data-seccion={seccion.id}
                    className={
                      seccion.id === relacionada?.id ? 'panel-seccion-relacionada' : undefined
                    }
                  >
                    <ContenidoSeccion seccion={seccion} />
                  </section>
                ))}
              </div>
              <div className="mt-10 border-t border-line pt-6">
                <Link
                  href={`/subarea/${encodeURIComponent(leccion.subareaSlug)}/${leccion.id}`}
                  className="btn btn-secondary w-full"
                >
                  Abrir en el lector
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
