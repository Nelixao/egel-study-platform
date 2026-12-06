'use client';

import Link from 'next/link';
import { isValidElement, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { marcarLeccionLeida } from '@/lib/progreso-lectura';
import { guardarPracticaPendiente } from '@/lib/practica-pendiente';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import { estiloDeSubarea } from '@/lib/area-estilo';
import {
  dividirEnSecciones,
  esTituloResumen,
  extraerResumen,
  nombreDeSeccion,
  quitarTituloDuplicado,
  type Seccion,
} from './secciones';
import TarjetasResumen from './TarjetasResumen';
import { IndiceDesplegable, IndiceLateral, type EstadoSeccion } from './IndiceLeccion';
import Autoevaluacion from './Autoevaluacion';
import {
  guardarAutoevaluacion,
  guardarModoLector,
  guardarUltimaSeccion,
  leerAutoevaluacion,
  leerModoLector,
  leerUltimaSeccion,
  type Autoevaluacion as AutoevaluacionLeccion,
  type ModoLector,
} from './preferencias-lector';

/** Desplazamiento suave salvo que el sistema pida reducir el movimiento. */
function comportamientoScroll(): ScrollBehavior {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ? 'auto'
    : 'smooth';
}

type LectorLeccionProps = {
  slug: string;
  subareaId: number;
  subareaNombre: string;
  leccionId: number;
  titulo: string;
  contenido: string;
  numero: number;
  total: number;
  siguienteId: number | null;
  esAdministrador: boolean;
};

/** Extrae el texto plano de los hijos que genera react-markdown. */
function textoPlano(nodo: ReactNode): string {
  if (typeof nodo === 'string' || typeof nodo === 'number') return String(nodo);
  if (Array.isArray(nodo)) return nodo.map(textoPlano).join('');
  if (isValidElement<{ children?: ReactNode }>(nodo)) {
    return textoPlano(nodo.props.children);
  }
  return '';
}

type TipoDestacado = {
  etiqueta: string;
  Icono: LucideIcon;
  contenedor: string;
  icono: string;
  titulo: string;
};

const DESTACADOS: { patron: RegExp; tipo: TipoDestacado }[] = [
  {
    patron: /^\s*(ejemplos?(\s+\p{L}+)?\s*:|por ejemplo\b)/iu,
    tipo: {
      etiqueta: 'Ejemplo',
      Icono: Lightbulb,
      contenedor: 'lectura-ejemplo',
      icono: 'lectura-ejemplo-icono',
      titulo: 'lectura-ejemplo-titulo',
    },
  },
  {
    patron: /^\s*(analog[ií]as?\s*:|imagina que\b|es como\b)/iu,
    tipo: {
      etiqueta: 'Analogía',
      Icono: Sparkles,
      contenedor: 'border border-accent/30 bg-accent-soft',
      icono: 'bg-surface text-accent-ink',
      titulo: 'text-accent-ink',
    },
  },
];

/** Número de columnas de una tabla (nodo hast de react-markdown). */
type NodoHast = { type?: string; tagName?: string; children?: NodoHast[] };
function contarColumnas(nodo: NodoHast | undefined): number {
  if (!nodo) return 0;
  if (nodo.tagName === 'tr') {
    return (nodo.children ?? []).filter(
      (hijo) => hijo.tagName === 'th' || hijo.tagName === 'td'
    ).length;
  }
  for (const hijo of nodo.children ?? []) {
    const columnas = contarColumnas(hijo);
    if (columnas > 0) return columnas;
  }
  return 0;
}

function detectarDestacado(children: ReactNode): TipoDestacado | null {
  const texto = textoPlano(children);
  return DESTACADOS.find(({ patron }) => patron.test(texto))?.tipo ?? null;
}

const componentesMarkdown: Components = {
  p: ({ children }) => {
    const destacado = detectarDestacado(children);
    if (!destacado) return <p>{children}</p>;
    const { Icono } = destacado;

    return (
      <aside
        aria-label={destacado.etiqueta}
        className={`not-prose my-8 flex gap-4 rounded-card p-5 sm:p-6 ${destacado.contenedor}`}
      >
        <span
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-card ${destacado.icono}`}
        >
          <Icono aria-hidden="true" className="h-5 w-5" strokeWidth={1.75} />
        </span>
        <div className="min-w-0 flex-1">
          <p
            className={`eyebrow ${destacado.titulo}`}
          >
            {destacado.etiqueta}
          </p>
          <p className="mt-1.5 text-[length:var(--reading-size)] leading-[var(--reading-leading)] text-ink [&_strong]:font-semibold [&_code]:rounded-md [&_code]:bg-surface [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-base">
            {children}
          </p>
        </div>
      </aside>
    );
  },
  h2: ({ children }) => {
    const texto =
      typeof children === 'string'
        ? children.toLocaleLowerCase()
        : Array.isArray(children)
          ? children
              .filter((child): child is string => typeof child === 'string')
              .join(' ')
              .toLocaleLowerCase()
          : '';
    const esProceso = /proceso|procedimiento|paso|método/.test(texto);

    return (
      <h2 className="lectura-h2 mt-12 flex items-center gap-3 border-b border-line pb-3 text-2xl font-semibold tracking-tight">
        <span className="lectura-h2-icono grid h-8 w-8 shrink-0 place-items-center rounded-lg">
          {esProceso ? (
            <svg
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.8}
                d="M12 8.25a3.75 3.75 0 1 0 0 7.5 3.75 3.75 0 0 0 0-7.5Zm0-5.25v2.25m0 13.5v2.25m9-9h-2.25m-13.5 0H3m15.364-6.364-1.591 1.591M7.227 16.773l-1.591 1.591m12.728 0-1.591-1.591M7.227 7.227 5.636 5.636"
              />
            </svg>
          ) : (
            <svg
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.8}
                d="m12 3 2.78 5.63 6.22.9-4.5 4.38 1.06 6.19L12 17.18l-5.56 2.92 1.06-6.19L3 9.53l6.22-.9L12 3Z"
              />
            </svg>
          )}
        </span>
        <span>{children}</span>
      </h2>
    );
  },
  ul: ({ children }) => (
    <ul className="my-6 space-y-2 pl-6 marker:text-ink-subtle">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="my-6 space-y-2 pl-6 marker:text-ink-muted">
      {children}
    </ol>
  ),
  li: ({ children }) => (
    <li className="pl-1">
      {children}
    </li>
  ),
  blockquote: ({ children }) => (
    <blockquote className="my-7 rounded-r-card border-l-4 border-line-strong bg-surface-muted px-5 py-4 not-italic text-ink [&>p]:my-1">
      {children}
    </blockquote>
  ),
  table: ({ node, children }) => {
    // Las tablas de 4 o más columnas pueden salir del ancho del texto en escritorio.
    const ancha = contarColumnas(node as NodoHast | undefined) >= 4;
    return (
      <div
        className={`lectura-tabla ${ancha ? 'lectura-tabla-ancha' : ''}`}
        tabIndex={0}
        role="region"
        aria-label="Tabla (desplázala horizontalmente si no cabe)"
      >
        <table>{children}</table>
      </div>
    );
  },
  img: (props) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...props}
      alt={props.alt ?? ''}
      loading="lazy"
      className="my-8 h-auto max-w-full rounded-card border border-line"
    />
  ),
};

function MarkdownLeccion({ children }: { children: string }) {
  return (
    <ReactMarkdown
      components={componentesMarkdown}
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[rehypeKatex]}
    >
      {children}
    </ReactMarkdown>
  );
}

/** Contenido de una sección; un "Resumen" con lista numerada va en tarjetas. */
function ContenidoSeccion({ seccion }: { seccion: Seccion }) {
  const resumen = useMemo(
    () => (esTituloResumen(seccion.titulo) ? extraerResumen(seccion.markdown) : null),
    [seccion]
  );
  if (!resumen) return <MarkdownLeccion>{seccion.markdown}</MarkdownLeccion>;
  return (
    <>
      {resumen.antes && <MarkdownLeccion>{resumen.antes}</MarkdownLeccion>}
      <TarjetasResumen puntos={resumen.puntos} />
      {resumen.despues && <MarkdownLeccion>{resumen.despues}</MarkdownLeccion>}
    </>
  );
}

export default function LectorLeccion({
  slug,
  subareaId,
  subareaNombre,
  leccionId,
  titulo,
  contenido,
  numero,
  total,
  siguienteId,
  esAdministrador,
}: LectorLeccionProps) {
  const router = useRouter();
  const articleRef = useRef<HTMLElement>(null);
  const [modoLectura, setModoLectura] = useState(false);
  const [preferirModoLectura, setPreferirModoLectura] = useState(false);
  const [errorProgreso, setErrorProgreso] = useState<string | null>(null);
  const [progresoLectura, setProgresoLectura] = useState(0);
  const [iniciandoPractica, setIniciandoPractica] = useState(false);
  const lecturaCompletada = progresoLectura >= 100;
  const rutaIndice = `/subarea/${encodeURIComponent(slug)}`;
  const estiloArea = estiloDeSubarea(slug);
  const secciones = useMemo(
    () => dividirEnSecciones(quitarTituloDuplicado(contenido, titulo)),
    [contenido, titulo]
  );
  const entradasIndice = useMemo(
    () => secciones.map((seccion) => ({ id: seccion.id, nombre: nombreDeSeccion(seccion) })),
    [secciones]
  );
  const mostrarIndice = secciones.some((seccion) => seccion.titulo !== null);
  const encabezadoRef = useRef<HTMLDivElement>(null);
  const inicioContenidoRef = useRef<HTMLDivElement>(null);
  const [seccionVisible, setSeccionVisible] = useState<string | null>(
    secciones[0]?.id ?? null
  );
  const [estadosSecciones, setEstadosSecciones] = useState<AutoevaluacionLeccion>({});
  const seccionesPorRepasar = secciones.filter(
    (seccion) => estadosSecciones[seccion.id] === 'repasar'
  );
  const seccionesEvaluables = secciones.filter((seccion) => seccion.titulo !== null);
  const totalEvaluadas = seccionesEvaluables.filter(
    (seccion) => estadosSecciones[seccion.id]
  ).length;

  function evaluarSeccion(id: string, estado: EstadoSeccion | undefined) {
    const siguiente = { ...estadosSecciones };
    if (estado) siguiente[id] = estado;
    else delete siguiente[id];
    setEstadosSecciones(siguiente);
    if (!guardarAutoevaluacion(leccionId, siguiente)) {
      setErrorProgreso('No pudimos guardar tu autoevaluación en este navegador.');
    }
  }

  // Modo paso a paso: una sección a la vez.
  const [modoElegido, setModoElegido] = useState<ModoLector>('completa');
  const [paso, setPaso] = useState(0);
  // Evita sobrescribir la última sección guardada antes de haberla leído.
  const [preferenciasCargadas, setPreferenciasCargadas] = useState(false);
  const hayVariasSecciones = secciones.length > 1;
  const modo: ModoLector = hayVariasSecciones ? modoElegido : 'completa';
  const pasoActual = Math.min(paso, Math.max(0, secciones.length - 1));
  const esUltimoPaso = pasoActual === secciones.length - 1;
  const seccionActiva =
    modo === 'pasos' ? (secciones[pasoActual]?.id ?? null) : seccionVisible;
  const seccionesMostradas =
    modo === 'pasos' ? secciones.slice(pasoActual, pasoActual + 1) : secciones;

  /** Borde inferior de la barra fija: lo que tapa el inicio de una sección. */
  function bordeEncabezado() {
    return encabezadoRef.current?.getBoundingClientRect().bottom ?? 0;
  }

  /** Desplaza la ventana para que el elemento quede justo bajo la barra fija. */
  function desplazarHasta(elemento: HTMLElement | null) {
    if (!elemento) return;
    const destino =
      elemento.getBoundingClientRect().top + window.scrollY - bordeEncabezado() - 16;
    window.scrollTo({ top: Math.max(0, destino), behavior: comportamientoScroll() });
  }

  // Guarda la última sección vista.
  useEffect(() => {
    if (preferenciasCargadas && seccionActiva) {
      guardarUltimaSeccion(leccionId, seccionActiva);
    }
  }, [leccionId, seccionActiva, preferenciasCargadas]);

  // Resalta en el índice la sección que se está leyendo (lectura completa).
  useEffect(() => {
    if (modo === 'pasos') return;
    let frameId: number | null = null;

    function detectarSeccion() {
      const limite = bordeEncabezado() + 32;
      const alFinal =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      let actual = secciones[0]?.id ?? null;
      for (const seccion of secciones) {
        const elemento = document.getElementById(seccion.id);
        if (!elemento) continue;
        if (elemento.getBoundingClientRect().top <= limite) actual = seccion.id;
      }
      // Al llegar al final, la última sección cuenta como actual aunque sea corta.
      if (alFinal && secciones.length > 0) actual = secciones[secciones.length - 1].id;
      setSeccionVisible(actual);
    }

    function programar() {
      if (frameId !== null) return;
      frameId = window.requestAnimationFrame(() => {
        frameId = null;
        detectarSeccion();
      });
    }

    detectarSeccion();
    window.addEventListener('scroll', programar, { passive: true });
    window.addEventListener('resize', programar);
    return () => {
      window.removeEventListener('scroll', programar);
      window.removeEventListener('resize', programar);
      if (frameId !== null) window.cancelAnimationFrame(frameId);
    };
  }, [secciones, modoLectura, modo]);

  /** En paso a paso, el avance de lectura es la proporción de secciones vistas. */
  function registrarAvancePasos(indice: number) {
    const porcentaje = Math.round(((indice + 1) / secciones.length) * 100);
    setProgresoLectura((actual) => Math.max(actual, porcentaje));
  }

  function mostrarPaso(indice: number) {
    const destino = Math.min(Math.max(indice, 0), secciones.length - 1);
    setPaso(destino);
    registrarAvancePasos(destino);
    // Tras pintar la nueva sección, vuelve al inicio del contenido.
    window.requestAnimationFrame(() => {
      desplazarHasta(inicioContenidoRef.current);
      document.getElementById(secciones[destino].id)?.focus({ preventScroll: true });
    });
  }

  function irASeccion(id: string) {
    if (modo === 'pasos') {
      const indice = secciones.findIndex((seccion) => seccion.id === id);
      if (indice >= 0) mostrarPaso(indice);
      return;
    }
    const elemento = document.getElementById(id);
    if (!elemento) return;
    desplazarHasta(elemento);
    elemento.focus({ preventScroll: true });
    setSeccionVisible(id);
  }

  function cambiarModo(nuevo: ModoLector) {
    if (nuevo === modo) return;
    if (!guardarModoLector(nuevo)) {
      setErrorProgreso('No pudimos guardar el modo de lectura en este navegador.');
    }
    setModoElegido(nuevo);
    if (nuevo === 'pasos') {
      // Empieza en la sección que se estaba leyendo.
      const indice = Math.max(
        0,
        secciones.findIndex((seccion) => seccion.id === seccionVisible)
      );
      mostrarPaso(indice);
    } else {
      const id = secciones[pasoActual]?.id;
      setSeccionVisible(id ?? null);
      window.requestAnimationFrame(() => {
        desplazarHasta(id ? document.getElementById(id) : null);
      });
    }
  }

  // Atajos de teclado del modo paso a paso: flechas izquierda y derecha.
  useEffect(() => {
    if (modo !== 'pasos') return;
    function alPulsarTecla(evento: KeyboardEvent) {
      if (evento.key !== 'ArrowRight' && evento.key !== 'ArrowLeft') return;
      if (evento.defaultPrevented || evento.altKey || evento.ctrlKey || evento.metaKey || evento.shiftKey) return;
      const objetivo = evento.target as HTMLElement | null;
      // No interferir con campos de texto ni con tablas que se desplazan con flechas.
      if (
        objetivo?.closest('input, textarea, select, [contenteditable="true"], .lectura-tabla')
      ) {
        return;
      }
      const siguiente = pasoActual + (evento.key === 'ArrowRight' ? 1 : -1);
      if (siguiente < 0 || siguiente >= secciones.length) return;
      evento.preventDefault();
      mostrarPaso(siguiente);
    }
    window.addEventListener('keydown', alPulsarTecla);
    return () => window.removeEventListener('keydown', alPulsarTecla);
  });

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      try {
        const preferencia = window.localStorage.getItem('modo-lectura-preferido');
        if (preferencia === 'true') {
          setPreferirModoLectura(true);
          setModoLectura(true);
        }
        // Modo completa / paso a paso y última sección vista de esta lección.
        const modoGuardado = leerModoLector();
        setModoElegido(modoGuardado);
        if (modoGuardado === 'pasos' && secciones.length > 1) {
          const ultima = leerUltimaSeccion(leccionId);
          const indice = Math.max(
            0,
            secciones.findIndex((seccion) => seccion.id === ultima)
          );
          setPaso(indice);
          const porcentaje = Math.round(((indice + 1) / secciones.length) * 100);
          setProgresoLectura((actual) => Math.max(actual, porcentaje));
        }
        setEstadosSecciones(leerAutoevaluacion(leccionId));
        setPreferenciasCargadas(true);
      } catch {
        setErrorProgreso(
          'No pudimos leer tu preferencia de modo lectura desde este navegador.'
        );
      }
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [leccionId, secciones]);

  useEffect(() => {
    if (modo === 'pasos') return;
    let frameId: number | null = null;

    function actualizarProgreso() {
      const article = articleRef.current;
      if (!article) return;

      const articleTop = article.getBoundingClientRect().top + window.scrollY;
      const distancia = article.offsetHeight - window.innerHeight;
      const porcentaje =
        distancia <= 0
          ? 100
          : ((window.scrollY - articleTop) / distancia) * 100;
      const siguienteProgreso = Math.min(
        100,
        Math.max(0, Math.round(porcentaje))
      );

      setProgresoLectura((actual) => Math.max(actual, siguienteProgreso));
    }

    function programarActualizacion() {
      if (frameId !== null) return;
      frameId = window.requestAnimationFrame(() => {
        frameId = null;
        actualizarProgreso();
      });
    }

    actualizarProgreso();
    window.addEventListener('scroll', programarActualizacion, { passive: true });
    window.addEventListener('resize', programarActualizacion);

    return () => {
      window.removeEventListener('scroll', programarActualizacion);
      window.removeEventListener('resize', programarActualizacion);
      if (frameId !== null) window.cancelAnimationFrame(frameId);
    };
  }, [modoLectura, modo]);

  useEffect(() => {
    if (!modoLectura) {
      document.body.classList.remove('reading-mode-active');
      return;
    }

    document.body.classList.add('reading-mode-active');
    function salirConEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setModoLectura(false);
    }
    window.addEventListener('keydown', salirConEscape);

    return () => {
      document.body.classList.remove('reading-mode-active');
      window.removeEventListener('keydown', salirConEscape);
    };
  }, [modoLectura]);

  function alternarPreferenciaModoLectura() {
    const siguientePreferencia = !preferirModoLectura;
    try {
      window.localStorage.setItem(
        'modo-lectura-preferido',
        String(siguientePreferencia)
      );
    } catch {
      setErrorProgreso(
        'No pudimos guardar tu preferencia de modo lectura en este navegador.'
      );
      return;
    }

    setPreferirModoLectura(siguientePreferencia);
    if (siguientePreferencia) setModoLectura(true);
  }

  function marcarComoLeida() {
    try {
      marcarLeccionLeida(slug, leccionId);
      setErrorProgreso(null);
      router.push(
        siguienteId
          ? `/subarea/${encodeURIComponent(slug)}/${siguienteId}`
          : rutaIndice
      );
    } catch {
      setErrorProgreso(
        'No pudimos guardar tu progreso. Revisa la configuración de almacenamiento de este navegador.'
      );
    }
  }

  function marcarCompletadaYPracticar() {
    try {
      marcarLeccionLeida(slug, leccionId);
      setErrorProgreso(null);
      setIniciandoPractica(true);
      guardarPracticaPendiente([subareaId]);
      router.push('/simulador');
    } catch {
      setIniciandoPractica(false);
      setErrorProgreso(
        'No pudimos guardar tu progreso. Revisa la configuración de almacenamiento de este navegador.'
      );
    }
  }

  return (
    <main className={`reading-page min-h-screen bg-canvas ${estiloArea.tema}`}>
      <div
        ref={encabezadoRef}
        className={`reading-progress-bar sticky z-40 border-b border-line bg-surface/95 px-4 py-3 backdrop-blur sm:px-6 ${
          modoLectura ? 'top-0' : 'top-16'
        }`}
      >
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          {modoLectura && (
            <button
              type="button"
              onClick={() => setModoLectura(false)}
              className="btn btn-secondary shrink-0 px-3 text-sm"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
              Salir
            </button>
          )}
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex items-center justify-between gap-3">
              <p
                className={`flex min-w-0 items-center gap-2 truncate text-sm font-semibold ${
                  lecturaCompletada ? 'text-success' : 'text-ink'
                }`}
              >
                {lecturaCompletada && (
                  <svg
                    className="h-4 w-4 shrink-0 achievement-icon"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="m5 12 4 4L19 6"
                    />
                  </svg>
                )}
                <span className="truncate">
                  {lecturaCompletada
                    ? '¡Has terminado esta lección!'
                    : `Lección ${numero} de ${total}`}
                </span>
              </p>
              <span className="shrink-0 text-xs tabular-nums text-ink-muted">
                {progresoLectura}%
              </span>
            </div>
            <div
              className="progress-track h-1.5"
              role="progressbar"
              aria-label="Progreso de lectura de la lección"
              aria-valuenow={progresoLectura}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={`progress-fill ${lecturaCompletada ? 'bg-success' : ''}`}
                style={{ width: `${progresoLectura}%` }}
              />
            </div>
          </div>
          {!modoLectura && (
            <div className="flex shrink-0 items-center gap-2">
              {esAdministrador && (
                <Link
                  href={`/admin/lecciones/${leccionId}/editar`}
                  className="btn btn-ghost px-3 text-sm"
                  aria-label="Editar lección"
                >
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="m16.862 4.487 1.687-1.687a1.875 1.875 0 1 1 2.652 2.652l-9.193 9.193a4.5 4.5 0 0 1-1.897 1.13l-2.685.806.806-2.685a4.5 4.5 0 0 1 1.13-1.897l7.5-7.5Zm0 0L19.5 7.125M18 14.25V19.5A2.25 2.25 0 0 1 15.75 21.75h-11.25A2.25 2.25 0 0 1 2.25 19.5V6.75A2.25 2.25 0 0 1 4.5 4.5h5.25"
                    />
                  </svg>
                  <span className="hidden sm:inline">Editar</span>
                </Link>
              )}
              <button
                type="button"
                onClick={() => setModoLectura(true)}
                className="btn btn-secondary px-3 text-sm"
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.8}
                    d="M12 6.25c2.6-1.5 5.85-1.5 8.5 0v12c-2.65-1.5-5.9-1.5-8.5 0m0-12c-2.6-1.5-5.85-1.5-8.5 0v12c2.65-1.5 5.9-1.5 8.5 0m0-12v12"
                  />
                </svg>
                <span className="hidden sm:inline">Modo Lectura</span>
                <span className="sm:hidden">Leer</span>
              </button>
              <button
                type="button"
                onClick={alternarPreferenciaModoLectura}
                aria-pressed={preferirModoLectura}
                aria-label={
                  preferirModoLectura
                    ? 'Desactivar modo lectura predeterminado'
                    : 'Recordar modo lectura como predeterminado'
                }
                title={
                  preferirModoLectura
                    ? 'Modo lectura predeterminado activado'
                    : 'Recordar modo lectura'
                }
                className={`btn px-3 text-sm ${
                  preferirModoLectura
                    ? 'border border-accent/40 bg-accent-soft text-accent-ink'
                    : 'btn-secondary text-ink-muted'
                }`}
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.8}
                    d="M6 4.75A1.75 1.75 0 0 1 7.75 3h8.5A1.75 1.75 0 0 1 18 4.75V21l-6-3.5L6 21V4.75Z"
                  />
                </svg>
                <span className="hidden sm:inline">
                  {preferirModoLectura ? 'Predeterminado' : 'Recordar'}
                </span>
              </button>
            </div>
          )}
        </div>
        {mostrarIndice && (
          <IndiceDesplegable
            entradas={entradasIndice}
            activa={seccionActiva}
            estados={estadosSecciones}
            onIr={irASeccion}
            className="mx-auto mt-3 max-w-3xl xl:hidden"
          />
        )}
      </div>

      <div className="lector-layout mx-auto max-w-[44rem] px-5 pb-20 pt-8 sm:px-8 sm:pt-12 xl:grid xl:max-w-[76rem] xl:grid-cols-[15rem_minmax(0,44rem)] xl:gap-12">
        {mostrarIndice ? (
          <IndiceLateral
            entradas={entradasIndice}
            activa={seccionActiva}
            estados={estadosSecciones}
            onIr={irASeccion}
            className={`hidden self-start overflow-y-auto xl:sticky xl:block ${
              modoLectura
                ? 'xl:top-28 xl:max-h-[calc(100vh-8rem)]'
                : 'xl:top-44 xl:max-h-[calc(100vh-12rem)]'
            }`}
          />
        ) : (
          <div className="hidden xl:block" aria-hidden="true" />
        )}
        <div className="min-w-0">
        {!modoLectura && (
          <Link
            href={rutaIndice}
            className="btn btn-ghost -ml-3 mb-8 px-3 text-sm font-medium"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 19l-7-7 7-7"
              />
            </svg>
            Índice de {subareaNombre}
          </Link>
        )}

        <article ref={articleRef} className="reading-content">
          <p className={`eyebrow ${estiloArea.texto}`}>
            {subareaNombre} · Lección {String(numero).padStart(2, '0')}
          </p>
          <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-ink sm:text-4xl">
            {titulo}
          </h1>
          <div className="my-8 h-px bg-line sm:my-10" />
          {hayVariasSecciones && (
            <div ref={inicioContenidoRef} className="mb-8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div role="group" aria-label="Modo de lectura" className="segmentado">
                  <button
                    type="button"
                    aria-pressed={modo === 'completa'}
                    onClick={() => cambiarModo('completa')}
                  >
                    Lectura completa
                  </button>
                  <button
                    type="button"
                    aria-pressed={modo === 'pasos'}
                    onClick={() => cambiarModo('pasos')}
                  >
                    Paso a paso
                  </button>
                </div>
                {modo === 'pasos' && (
                  <p className="hidden text-xs text-ink-muted sm:block">
                    Usa las flechas <kbd className="tecla">←</kbd>{' '}
                    <kbd className="tecla">→</kbd> para cambiar de sección
                  </p>
                )}
              </div>
              {modo === 'pasos' && (
                <div>
                  <div className="mb-2 flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-semibold text-ink">
                      Sección {pasoActual + 1} de {secciones.length}
                    </span>
                    <span className="truncate text-ink-muted">
                      {nombreDeSeccion(secciones[pasoActual])}
                    </span>
                  </div>
                  <div
                    className="progress-track"
                    role="progressbar"
                    aria-label="Secciones recorridas"
                    aria-valuenow={pasoActual + 1}
                    aria-valuemin={1}
                    aria-valuemax={secciones.length}
                  >
                    <div
                      className="progress-fill progress-fill-area"
                      style={{ width: `${((pasoActual + 1) / secciones.length) * 100}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
          <div className="prose lectura prose-headings:font-semibold prose-headings:tracking-tight prose-h3:mt-8 prose-h3:text-xl">
            {seccionesMostradas.map((seccion) => (
              <section
                key={seccion.id}
                id={seccion.id}
                tabIndex={-1}
                aria-label={nombreDeSeccion(seccion)}
                className={`lectura-seccion ${modo === 'pasos' ? 'lectura-paso' : ''}`}
              >
                <ContenidoSeccion seccion={seccion} />
                {seccion.titulo !== null && (
                  <Autoevaluacion
                    nombreSeccion={nombreDeSeccion(seccion)}
                    estado={estadosSecciones[seccion.id]}
                    onCambiar={(estado) => evaluarSeccion(seccion.id, estado)}
                  />
                )}
              </section>
            ))}
          </div>
          {modo === 'pasos' && (
            <nav
              aria-label="Navegación entre secciones"
              className="mt-10 flex items-center justify-between gap-3 border-t border-line pt-6"
            >
              <button
                type="button"
                onClick={() => mostrarPaso(pasoActual - 1)}
                disabled={pasoActual === 0}
                className="btn btn-secondary"
              >
                <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                Anterior
              </button>
              <span className="text-sm tabular-nums text-ink-muted">
                {pasoActual + 1} / {secciones.length}
              </span>
              <button
                type="button"
                onClick={() => mostrarPaso(pasoActual + 1)}
                disabled={esUltimoPaso}
                className="btn btn-primary"
              >
                Siguiente
                <ChevronRight aria-hidden="true" className="h-4 w-4" />
              </button>
            </nav>
          )}
        </article>

        {errorProgreso && (
          <p
            className="mt-8 rounded-card border border-danger/30 bg-danger-soft p-4 text-sm text-danger"
            role="alert"
          >
            {errorProgreso}
          </p>
        )}

        {(modo === 'completa' || esUltimoPaso) && (
        <div className="mt-12 border-t border-line pt-8 sm:mt-16">
          {totalEvaluadas > 0 && (
            <section
              aria-label="Resumen de tu autoevaluación"
              className={`mb-8 rounded-card border p-5 ${
                seccionesPorRepasar.length > 0
                  ? 'border-danger/30 bg-danger-soft'
                  : 'border-success/30 bg-success-soft'
              }`}
            >
              {seccionesPorRepasar.length > 0 ? (
                <>
                  <p className="font-semibold text-ink">
                    <span aria-hidden="true" className="mr-1.5 text-danger">✗</span>
                    {seccionesPorRepasar.length === 1
                      ? 'Te quedó 1 sección por repasar'
                      : `Te quedaron ${seccionesPorRepasar.length} secciones por repasar`}
                  </p>
                  <ul className="mt-3 space-y-1.5">
                    {seccionesPorRepasar.map((seccion) => (
                      <li key={seccion.id}>
                        <a
                          href={`#${seccion.id}`}
                          onClick={(evento) => {
                            evento.preventDefault();
                            irASeccion(seccion.id);
                          }}
                          className="text-sm font-medium text-ink underline decoration-danger/50 underline-offset-4 hover:decoration-danger"
                        >
                          {nombreDeSeccion(seccion)}
                        </a>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="font-semibold text-ink">
                  <span aria-hidden="true" className="mr-1.5 text-success">✓</span>
                  {totalEvaluadas === seccionesEvaluables.length
                    ? 'Marcaste todas las secciones como entendidas.'
                    : `No tienes secciones por repasar (evaluaste ${totalEvaluadas} de ${seccionesEvaluables.length}).`}
                </p>
              )}
            </section>
          )}
          {lecturaCompletada && (
            <div className="mb-6 flex flex-col items-center gap-2 text-center">
              <svg
                className="h-12 w-12 text-success achievement-icon"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.7}
                  d="M8 21h8m-4-4v4m-5-17h10v5a5 5 0 0 1-10 0V4Zm0 2H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4"
                />
              </svg>
              <p className="text-sm font-semibold text-success">
                ¡Lectura completada! Ya puedes poner a prueba lo aprendido.
              </p>
            </div>
          )}
          <p className="mb-4 text-center text-sm text-ink-muted">
            {!lecturaCompletada
              ? 'Sigue leyendo hasta el final para desbloquear tu práctica.'
              : 'Refuerza lo que acabas de aprender con preguntas de esta subárea.'}
          </p>
          <button
            type="button"
            onClick={marcarCompletadaYPracticar}
            disabled={!lecturaCompletada || iniciandoPractica}
            className="btn btn-primary min-h-14 w-full px-6 text-base"
          >
            {iniciandoPractica
              ? 'Abriendo la práctica…'
              : 'Marcar como completada y practicar'}
            <span aria-hidden="true">→</span>
          </button>
          {siguienteId && (
            <button
              type="button"
              onClick={marcarComoLeida}
              className="btn btn-ghost mt-3 min-h-12 w-full text-sm"
            >
              Continuar con la siguiente lección
            </button>
          )}
          {!siguienteId && (
            <Link
              href={rutaIndice}
              className="btn btn-ghost mt-3 min-h-12 w-full text-sm"
            >
              Volver al índice de {subareaNombre}
            </Link>
          )}
        </div>
        )}
        </div>
      </div>
    </main>
  );
}
