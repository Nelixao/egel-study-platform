import { Fragment } from 'react';

/** Muestra **negritas** de markdown; el resto, como texto plano. */
export function TextoConNegritas({ texto }: { texto: string }) {
  const partes = texto.split(/\*\*(.+?)\*\*/g);
  return (
    <>
      {partes.map((parte, indice) =>
        indice % 2 === 1 ? (
          <strong key={indice} className="font-semibold text-ink">
            {parte.replace(/`/g, '')}
          </strong>
        ) : (
          <Fragment key={indice}>{parte.replace(/`/g, '')}</Fragment>
        )
      )}
    </>
  );
}
