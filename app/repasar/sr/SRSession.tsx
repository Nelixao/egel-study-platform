'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import Flashcards from '../../banco/[slug]/Flashcards';
import { obtenerIdsPendientesHoy } from '@/lib/repaso-espaciado';

type PreguntaSR = {
  id: number;
  enunciado: string;
  opcionA: string;
  opcionB: string;
  opcionC: string;
  respuestaCorrecta: string;
  explicacion: string | null;
  pista: string | null;
  dificultad: string | null;
  leccionId: number | null;
  leccionTitulo: string | null;
  subareaSlug: string;
  subareaNombre: string;
};

export default function SRSession({
  preguntas,
}: {
  preguntas: PreguntaSR[];
}) {
  const [idsPendientes, setIdsPendientes] = useState<number[]>([]);
  const [visitadas, setVisitadas] = useState<Set<number>>(() => new Set());
  const [cargado, setCargado] = useState(false);

  const preguntasPorId = useMemo(
    () => new Map(preguntas.map((p) => [p.id, p])),
    [preguntas]
  );

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const disponibles = new Set(preguntas.map((p) => p.id));
      setIdsPendientes(
        obtenerIdsPendientesHoy().filter((id) => disponibles.has(id))
      );
      setCargado(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [preguntas]);

  const pendientes = idsPendientes
    .map((id) => preguntasPorId.get(id))
    .filter((p): p is PreguntaSR => p !== undefined);

  const actual = pendientes.find((p) => !visitadas.has(p.id));
  const total = idsPendientes.length;
  const completadas = visitadas.size;

  function avanzar(preguntaId: number) {
    setVisitadas((prev) => {
      const siguiente = new Set(prev);
      siguiente.add(preguntaId);
      return siguiente;
    });
  }

  return (
    <main className="bg-ios-canvas min-h-screen">
      <header className="glass-nav">
        <div className="max-w-3xl mx-auto px-5 py-6">
          <Link
            href="/hoy"
            className="text-sm text-[#007AFF] hover:underline mb-3 inline-block"
          >
            ← Volver a Hoy
          </Link>
          <p className="text-xs font-semibold text-violet-300 uppercase tracking-widest">
            Repaso espaciado
          </p>
          <h1 className="text-3xl font-bold text-slate-100 tracking-tight mt-1">
            Tarjetas de hoy
          </h1>
          {cargado && (
            <p className="text-sm text-slate-300 mt-2">
              {completadas} de {total}{' '}
              {total === 1 ? 'tarjeta completada' : 'tarjetas completadas'}
            </p>
          )}
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-5 py-8">
        {!cargado ? (
          <div className="glass-card-strong rounded-[22px] p-8 text-center text-sm text-slate-400">
            Cargando tarjetas de repaso…
          </div>
        ) : total === 0 ? (
          <div className="glass-card-strong rounded-[22px] p-8 text-center">
            <p className="text-4xl mb-3" aria-hidden="true">
              🎉
            </p>
            <h2 className="text-xl font-semibold text-slate-100">
              No tienes tarjetas pendientes hoy
            </h2>
            <p className="text-sm text-slate-300 mt-2">
              Las tarjetas aparecen aquí según los intervalos de repaso. ¡Sigue
              practicando para generar más!
            </p>
            <Link
              href="/simulador"
              className="inline-flex mt-5 bg-gradient-to-r from-violet-500 to-indigo-500 hover:brightness-110 text-white text-sm font-semibold px-5 py-3 rounded-xl tap-scale transition-all shadow-md shadow-violet-500/20"
            >
              Ir al simulador
            </Link>
          </div>
        ) : actual ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between px-1 mb-2">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">
                {actual.subareaNombre}
              </p>
              <p className="text-xs font-mono text-slate-500">
                {completadas + 1} / {total}
              </p>
            </div>
            <Flashcards
              key={actual.id}
              preguntas={[actual]}
              onRespuesta={(preguntaId) => avanzar(preguntaId)}
              onComplete={() => avanzar(actual.id)}
              onCompleteLabel={
                pendientes.filter((p) => !visitadas.has(p.id) && p.id !== actual.id).length > 0
                  ? 'Siguiente tarjeta →'
                  : 'Terminar sesión'
              }
            />
          </div>
        ) : (
          <div className="glass-card-strong rounded-[22px] p-8 text-center">
            <p className="text-4xl mb-3" aria-hidden="true">
              ✅
            </p>
            <h2 className="text-xl font-semibold text-slate-100">
              ¡Sesión completada!
            </h2>
            <p className="text-sm text-slate-300 mt-2">
              Repasaste {completadas}{' '}
              {completadas === 1 ? 'tarjeta' : 'tarjetas'} hoy. Los intervalos
              se actualizaron según tus respuestas.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center mt-5">
              <Link
                href="/hoy"
                className="inline-flex items-center justify-center bg-gradient-to-r from-violet-500 to-indigo-500 hover:brightness-110 text-white text-sm font-semibold px-5 py-3 rounded-xl tap-scale transition-all shadow-md shadow-violet-500/20"
              >
                Volver a Hoy
              </Link>
              <Link
                href="/simulador"
                className="inline-flex items-center justify-center bg-white/5 border border-white/10 text-slate-200 text-sm font-semibold px-5 py-3 rounded-xl hover:bg-white/10 tap-scale transition-all"
              >
                Seguir practicando
              </Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
