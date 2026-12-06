'use client';

/**
 * Renderizado del markdown de una lección. Lo usan el lector de lecciones y
 * el panel lateral que abre una lección desde una pregunta.
 */
import { isValidElement, useMemo, type ReactNode } from 'react';
import { Lightbulb, Sparkles, type LucideIcon } from 'lucide-react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import { esTituloResumen, extraerResumen, type Seccion } from './secciones';
import TarjetasResumen from './TarjetasResumen';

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

export function MarkdownLeccion({ children }: { children: string }) {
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
export function ContenidoSeccion({ seccion }: { seccion: Seccion }) {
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
