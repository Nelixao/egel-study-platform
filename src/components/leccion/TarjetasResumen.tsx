'use client';

import { useState, type ComponentProps } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import type { PuntoResumen } from './secciones';

/** Markdown en línea: los párrafos se vuelven <span> para caber en un botón. */
const componentesEnLinea: ComponentProps<typeof ReactMarkdown>['components'] = {
  p: ({ children }) => <span>{children}</span>,
};

function MarkdownEnLinea({ children }: { children: string }) {
  return (
    <ReactMarkdown
      components={componentesEnLinea}
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[rehypeKatex]}
    >
      {children}
    </ReactMarkdown>
  );
}

/** Puntos de un resumen como tarjetas que se voltean al tocarlas. */
export default function TarjetasResumen({ puntos }: { puntos: PuntoResumen[] }) {
  const [volteadas, setVolteadas] = useState<boolean[]>(() => puntos.map(() => false));
  const todasVolteadas = volteadas.every(Boolean);

  function voltear(indice: number) {
    setVolteadas((actuales) =>
      actuales.map((valor, i) => (i === indice ? !valor : valor))
    );
  }

  return (
    <div className="not-prose my-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-muted">
          Intenta recordar cada punto y toca la tarjeta para comprobarlo.
        </p>
        <button
          type="button"
          onClick={() => setVolteadas(puntos.map(() => !todasVolteadas))}
          className="btn btn-ghost min-h-9 px-3 text-sm"
        >
          {todasVolteadas ? 'Ocultar todas' : 'Voltear todas'}
        </button>
      </div>
      <ol className="grid gap-4 sm:grid-cols-2">
        {puntos.map((punto, indice) => {
          const volteada = volteadas[indice];
          return (
            <li key={indice}>
              <button
                type="button"
                onClick={() => voltear(indice)}
                aria-pressed={volteada}
                className="tarjeta-volteo"
              >
                <span className="tarjeta-volteo-interior">
                  <span className="tarjeta-cara tarjeta-frente" aria-hidden={volteada}>
                    <span className="tarjeta-numero">{indice + 1}</span>
                    <span className="tarjeta-frente-texto">
                      <MarkdownEnLinea>{punto.frente}</MarkdownEnLinea>
                    </span>
                    <span className="tarjeta-pista">
                      <span aria-hidden="true">↻</span> Toca para ver el punto completo
                    </span>
                  </span>
                  <span className="tarjeta-cara tarjeta-reverso" aria-hidden={!volteada}>
                    <span className="tarjeta-numero">{indice + 1}</span>
                    <span className="tarjeta-reverso-texto">
                      <MarkdownEnLinea>{punto.completo}</MarkdownEnLinea>
                    </span>
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
