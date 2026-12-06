
'use client';

import { useEffect, useState } from 'react';

type Borrador = {
  id: number;
  enunciado: string;
  opcionA: string;
  opcionB: string;
  opcionC: string;
  respuestaCorrecta: string;
  explicacion: string | null;
  subareaNombre: string | null;
  areaNombre: string | null;
};

export default function BorradoresPage() {
  const [borradores, setBorradores] = useState<Borrador[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function cargar(estaActivo: () => boolean = () => true) {
    try {
      const res = await fetch('/api/borradores');
      const data = await res.json();
      if (estaActivo()) {
        setBorradores(data.borradores || []);
      }
    } catch {
      if (estaActivo()) {
        setError('Error cargando borradores');
      }
    } finally {
      if (estaActivo()) {
        setCargando(false);
      }
    }
  }

  useEffect(() => {
    let activo = true;

    async function cargarInicial() {
      await cargar(() => activo);
    }

    void cargarInicial();
    return () => {
      activo = false;
    };
  }, []);

  async function aprobar(id: number) {
    await fetch(`/api/preguntas/${id}/aprobar`, { method: 'POST' });
    setCargando(true);
    cargar();
  }

  async function descartar(id: number) {
    if (!confirm('¿Descartar esta pregunta? Se eliminará permanentemente.')) return;
    await fetch(`/api/preguntas/${id}`, { method: 'DELETE' });
    setCargando(true);
    cargar();
  }

  if (cargando) {
    return (
      <main className="min-h-screen bg-canvas p-8">
        <p className="text-ink-muted">Cargando borradores...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-canvas">
      <header className="border-b border-line bg-surface">
        <div className="max-w-5xl mx-auto px-6 py-6">
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            Borradores generados por IA
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            {borradores.length} preguntas pendientes de revisión
          </p>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-6 py-10 space-y-4">
        {error && (
          <div className="rounded-xl border border-danger/30 bg-danger-soft p-4 text-danger">
            {error}
          </div>
        )}

        {borradores.length === 0 ? (
          <div className="card rounded-card border-dashed p-10 text-center">
            <p className="text-ink-muted">No hay borradores pendientes.</p>
            <p className="text-sm text-ink-muted mt-2">
              Sube un PDF en la Biblioteca y genera preguntas.
            </p>
          </div>
        ) : (
          borradores.map((b) => (
            <article
              key={b.id}
              className="card rounded-card p-6"
            >
              <div className="flex items-center gap-2 mb-3">
                <span className="rounded-full border border-warning/20 bg-warning-soft px-2 py-1 text-xs font-medium text-warning">
                  Borrador #{b.id}
                </span>
                {b.areaNombre && (
                  <span className="text-xs text-ink-muted">
                    {b.areaNombre} → {b.subareaNombre}
                  </span>
                )}
              </div>

              <p className="mb-4 font-medium text-ink">{b.enunciado}</p>

              <ul className="space-y-2 mb-4">
                {[
                  { letra: 'A', texto: b.opcionA },
                  { letra: 'B', texto: b.opcionB },
                  { letra: 'C', texto: b.opcionC },
                ].map((op) => (
                  <li
                    key={op.letra}
                    className={`flex gap-3 p-3 rounded-lg border ${
                      op.letra === b.respuestaCorrecta
                        ? 'border-success/30 bg-success-soft'
                        : 'border-line bg-surface-muted'
                    }`}
                  >
                    <span className="font-semibold text-ink-muted">
                      {op.letra})
                    </span>
                    <span className="text-ink-muted">{op.texto}</span>
                  </li>
                ))}
              </ul>

              {b.explicacion && (
                <div className="mb-4 border-t border-line pt-3">
                  <p className="mb-1 text-xs font-semibold text-ink-muted">
                    Explicación
                  </p>
                  <p className="text-sm text-ink-muted">{b.explicacion}</p>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => aprobar(b.id)}
                  className="rounded-xl bg-success px-4 py-2 text-sm font-semibold text-on-accent transition hover:brightness-110"
                >
                  Aprobar
                </button>
                <button
                  onClick={() => descartar(b.id)}
                  className="rounded-xl border border-danger/30 px-4 py-2 text-sm font-medium text-danger transition hover:bg-danger-soft"
                >
                  Descartar
                </button>
              </div>
            </article>
          ))
        )}
      </div>
    </main>
  );
}
