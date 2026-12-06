'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function GenerarPreguntas({
  documentoId,
}: {
  documentoId: number;
}) {
  const [generando, setGenerando] = useState(false);
  const [mensaje, setMensaje] = useState<{
    tipo: 'ok' | 'error';
    texto: string;
  } | null>(null);
  const router = useRouter();

  async function generar() {
    setGenerando(true);
    setMensaje(null);

    try {
      const res = await fetch('/api/generar-preguntas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentoId, cantidad: 5 }),
      });

      const data = await res.json();

      if (!res.ok) {
        setMensaje({ tipo: 'error', texto: data.error || 'Error al generar' });
      } else {
        setMensaje({
          tipo: 'ok',
          texto: `✅ ${data.total} preguntas generadas. Revísalas en el panel de borradores.`,
        });
      }
    } catch {
      setMensaje({ tipo: 'error', texto: 'Error de conexión' });
    } finally {
      setGenerando(false);
    }
  }

  return (
    <div className="bg-accent-soft border border-accent rounded-xl p-6">
      <h3 className="font-semibold text-surface mb-2">
        Generar preguntas automáticamente
      </h3>
      <p className="text-sm text-accent-ink mb-4">
        La IA generará 5 preguntas de opción múltiple basadas en el texto
        extraído. Se guardarán como borradores para que las revises.
      </p>

      {mensaje && (
        <div
          className={`text-sm rounded-lg p-3 mb-4 ${
            mensaje.tipo === 'ok'
              ? 'bg-success-soft text-success border border-success'
              : 'bg-danger-soft text-danger border border-danger'
          }`}
        >
          {mensaje.texto}
        </div>
      )}

      <button
        onClick={generar}
        disabled={generando}
        className="bg-accent hover:bg-accent-hover disabled:opacity-50 text-on-accent font-medium px-5 py-2.5 rounded-lg"
      >
        {generando ? 'Generando...' : 'Generar preguntas con IA'}
      </button>

      {mensaje?.tipo === 'ok' && (
        <button
          onClick={() => router.push('/admin/borradores')}
          className="ml-3 border border-accent text-accent-ink font-medium px-5 py-2.5 rounded-lg hover:bg-accent-soft"
        >
          Ver borradores
        </button>
      )}
    </div>
  );
}