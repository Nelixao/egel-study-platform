'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { obtenerPreguntasAleatorias } from '@/app/actions/simulador';
import { guardarIntento } from '@/lib/progreso';
import { registrarRespuestaSR } from '@/lib/repaso-espaciado';
import LogroModal from '@/components/LogroModal';
import Pomodoro from '@/components/Pomodoro';
import EstudioErrorModal, {
  type EstudioErrorLeccion,
  type EstudioErrorPregunta,
} from '@/components/EstudioErrorModal';
import PistaBoton from '@/components/PistaBoton';

type Subarea = { id: number; nombre: string; slug: string };
type Area = { id: number; nombre: string; subareas: Subarea[] };
type Seccion = { id: number; nombre: string; areas: Area[] };
type Pregunta = EstudioErrorPregunta & {
  id: number;
  subareaId: number | null;
  leccionId: number | null;
  subareaSlug: string;
  leccionTitulo: string | null;
  pista?: string | null;
};

type Modo = 'practica' | 'examen';
type Fase = 'config' | Modo | 'resultado';

export default function SimuladorForm({ estructura }: { estructura: Seccion[] }) {
  const [fase, setFase] = useState<Fase>('config');
  const [modo, setModo] = useState<Modo>('examen');
  const [subareasSel, setSubareasSel] = useState<number[]>([]);
  const [cantidad, setCantidad] = useState(10);
  const [minutos, setMinutos] = useState(15);
  const [error, setError] = useState<string | null>(null);
  const [preguntas, setPreguntas] = useState<Pregunta[]>([]);
  const [indice, setIndice] = useState(0);
  const [respuestas, setRespuestas] = useState<Record<number, string>>({});
  const [estudioError, setEstudioError] = useState<{
    pregunta: EstudioErrorPregunta;
    leccion: EstudioErrorLeccion;
  } | null>(null);
  const [segundos, setSegundos] = useState(0);
  const [mostrarCelebracion, setMostrarCelebracion] = useState(false);
  const [detalleCelebracion, setDetalleCelebracion] = useState('');
  const [modoEnfoque, setModoEnfoque] = useState(false);
  const intervaloRef = useRef<NodeJS.Timeout | null>(null);
  const preguntasRef = useRef<Pregunta[]>([]);
  const respuestasRef = useRef<Record<number, string>>({});
  const finalizadoRef = useRef(false);
  const inicioAutomaticoRef = useRef(false);

  const terminar = useCallback(() => {
    if (finalizadoRef.current) return;
    finalizadoRef.current = true;

    if (intervaloRef.current) clearInterval(intervaloRef.current);

    const subareaSlugPorId = new Map(
      estructura.flatMap((seccion) =>
        seccion.areas.flatMap((area) =>
          area.subareas.map((subarea) => [subarea.id, subarea.slug] as const)
        )
      )
    );
    const fecha = new Date().toISOString();

    for (const pregunta of preguntasRef.current) {
      const respuesta = respuestasRef.current[pregunta.id];
      const subareaSlug = pregunta.subareaId
        ? subareaSlugPorId.get(pregunta.subareaId)
        : undefined;

      if (modo === 'examen' && respuesta && subareaSlug) {
        const correcta = respuesta === pregunta.respuestaCorrecta;
        guardarIntento({
          subareaSlug,
          preguntaId: pregunta.id,
          correcta,
          fecha,
        });
        registrarRespuestaSR(pregunta.id, correcta);
      }
    }

    const correctas = preguntasRef.current.filter(
      (pregunta) =>
        respuestasRef.current[pregunta.id] === pregunta.respuestaCorrecta
    ).length;
    setDetalleCelebracion(
      `${correctas} de ${preguntasRef.current.length} respuestas correctas.`
    );
    setMostrarCelebracion(true);
    setModoEnfoque(false);
    setFase('resultado');
  }, [estructura, modo]);

  const iniciar = useCallback(
    async (modoElegido: Modo, subareasElegidas: number[] = subareasSel) => {
      setError(null);
      if (subareasElegidas.length === 0) {
        setError('Selecciona al menos una subárea');
        return;
      }

      const resultado = await obtenerPreguntasAleatorias(
        subareasElegidas,
        cantidad
      );

      if ('error' in resultado) {
        setError(resultado.error ?? null);
        return;
      }

      setPreguntas(resultado.preguntas);
      preguntasRef.current = resultado.preguntas;
      respuestasRef.current = {};
      setRespuestas({});
      setIndice(0);
      setSegundos(minutos * 60);
      setModo(modoElegido);
      finalizadoRef.current = false;
      setMostrarCelebracion(false);
      setFase(modoElegido);
    },
    [cantidad, minutos, subareasSel]
  );

  useEffect(() => {
    let activo = true;

    async function aplicarPracticaPendiente() {
      await Promise.resolve();
      if (!activo) return;

      let valorGuardado: string | null;
      try {
        valorGuardado = window.localStorage.getItem('practica-pendiente');
        if (valorGuardado === null) return;
        window.localStorage.removeItem('practica-pendiente');
      } catch {
        setError(
          'No pudimos leer la práctica pendiente. Revisa el almacenamiento de este navegador.'
        );
        return;
      }

      let practicaPendiente: unknown;
      try {
        practicaPendiente = JSON.parse(valorGuardado);
      } catch {
        setError('La práctica pendiente no tiene un formato válido.');
        return;
      }

      if (
        !practicaPendiente ||
        typeof practicaPendiente !== 'object' ||
        !('subareas' in practicaPendiente) ||
        !Array.isArray(practicaPendiente.subareas) ||
        !('iniciar' in practicaPendiente) ||
        typeof practicaPendiente.iniciar !== 'boolean'
      ) {
        setError('La práctica pendiente no tiene un formato válido.');
        return;
      }

      const idsDisponibles = new Set(
        estructura.flatMap((seccion) =>
          seccion.areas.flatMap((area) =>
            area.subareas.map((subarea) => subarea.id)
          )
        )
      );
      const subareasSolicitadas = [
        ...new Set(
          practicaPendiente.subareas.filter(
            (id): id is number =>
              typeof id === 'number' &&
              Number.isSafeInteger(id) &&
              idsDisponibles.has(id)
          )
        ),
      ];

      if (subareasSolicitadas.length === 0) {
        setError('No encontramos subáreas disponibles para iniciar la práctica.');
        return;
      }

      setSubareasSel(subareasSolicitadas);
      setCantidad(10);

      if (practicaPendiente.iniciar && !inicioAutomaticoRef.current) {
        inicioAutomaticoRef.current = true;
        await iniciar('practica', subareasSolicitadas);
      }
    }

    void aplicarPracticaPendiente();
    return () => {
      activo = false;
    };
  }, [iniciar, estructura]);

  useEffect(() => {
    if (fase !== 'examen') return;

    intervaloRef.current = setInterval(() => {
      setSegundos((s) => {
        if (s <= 1) {
          terminar();
          return 0;
        }
        return s - 1;
      });
    }, 1000);

    return () => {
      if (intervaloRef.current) clearInterval(intervaloRef.current);
    };
  }, [fase, terminar]);

  useEffect(() => {
    if (!modoEnfoque) {
      document.body.classList.remove('focus-mode-active');
      return;
    }

    document.body.classList.add('focus-mode-active');
    function salirConEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setModoEnfoque(false);
    }
    window.addEventListener('keydown', salirConEscape);

    return () => {
      document.body.classList.remove('focus-mode-active');
      window.removeEventListener('keydown', salirConEscape);
    };
  }, [modoEnfoque]);

  function toggleSubarea(id: number) {
    setSubareasSel((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function seleccionarTodas() {
    const todas = estructura.flatMap((s) =>
      s.areas.flatMap((a) => a.subareas.map((sub) => sub.id))
    );
    setSubareasSel(todas);
  }

  function limpiarSeleccion() {
    setSubareasSel([]);
  }

  function responder(opcion: string) {
    const preguntaActual = preguntas[indice];
    if (modo === 'practica' && respuestasRef.current[preguntaActual.id]) return;
    const actualizadas = {
      ...respuestasRef.current,
      [preguntaActual.id]: opcion,
    };
    respuestasRef.current = actualizadas;
    setRespuestas(actualizadas);

    if (modo === 'practica' && preguntaActual.subareaId) {
      const slug = estructura
        .flatMap((seccion) => seccion.areas)
        .flatMap((area) => area.subareas)
        .find((subarea) => subarea.id === preguntaActual.subareaId)?.slug;
      const correcta = opcion === preguntaActual.respuestaCorrecta;
      if (slug) {
        guardarIntento({
          subareaSlug: slug,
          preguntaId: preguntaActual.id,
          correcta,
          fecha: new Date().toISOString(),
        });
      }
      registrarRespuestaSR(preguntaActual.id, correcta);
    }
  }

  function abrirEstudioError(pregunta: Pregunta) {
    setEstudioError({
      pregunta,
      leccion:
        pregunta.leccionId && pregunta.leccionTitulo
          ? {
              id: pregunta.leccionId,
              titulo: pregunta.leccionTitulo,
              slug: pregunta.subareaSlug,
            }
          : null,
    });
  }

  function siguiente() {
    if (indice < preguntas.length - 1) setIndice(indice + 1);
    else terminar();
  }

  function anterior() {
    if (indice > 0) setIndice(indice - 1);
  }

  function reiniciar() {
    finalizadoRef.current = false;
    setMostrarCelebracion(false);
    setModoEnfoque(false);
    preguntasRef.current = [];
    respuestasRef.current = {};
    setFase('config');
    setPreguntas([]);
    setRespuestas({});
    setIndice(0);
  }

  if (fase === 'config') {
    const hayPreseleccion = subareasSel.length > 0;

    return (
      <div className="space-y-6">
        {hayPreseleccion && (
          <div className="glass-card-strong rounded-[22px] p-5 border-l-4 border-[#007AFF] animate-slide-up">
            <p className="text-sm leading-relaxed text-slate-300">
              Ya seleccionamos las subáreas por ti. Puedes ajustar la cantidad
              de preguntas y el tiempo antes de comenzar.
            </p>
          </div>
        )}

        <section className="glass-card-strong rounded-[22px] p-6 animate-slide-up">
          <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-200">
              Subáreas a incluir
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={seleccionarTodas}
                className="min-h-12 px-3 text-sm font-semibold text-[#60A5FA] hover:bg-[#007AFF]/10 rounded-lg transition-colors tap-scale"
              >
                Seleccionar todo
              </button>
              {subareasSel.length > 0 && (
                <button
                  type="button"
                  onClick={limpiarSeleccion}
                  className="min-h-12 rounded-lg px-3 text-sm font-semibold text-slate-300 transition-colors hover:bg-slate-700/60 hover:text-white tap-scale"
                >
                  Limpiar
                </button>
              )}
            </div>
          </div>

          <div className="space-y-6">
            {estructura.map((seccion) => (
              <div key={seccion.id}>
                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
                  {seccion.nombre}
                </p>
                <div className="space-y-4">
                  {seccion.areas.map((area) => (
                    <div key={area.id}>
                      <p className="mb-2 text-sm font-semibold text-slate-200">
                        {area.nombre}
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {area.subareas.map((sub) => {
                          const activa = subareasSel.includes(sub.id);
                          return (
                            <label
                              key={sub.id}
                              className={`flex min-h-12 items-center gap-3 text-base cursor-pointer px-3.5 py-3 rounded-xl transition-all tap-scale ${
                                activa
                                  ? 'bg-cyan-400/10 font-medium text-cyan-200'
                                  : 'bg-slate-800/60 text-slate-300 hover:bg-slate-700/70'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={activa}
                                onChange={() => toggleSubarea(sub.id)}
                                className="peer sr-only"
                              />
                              <span
                                className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md border transition-all peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-cyan-300 ${
                                  activa
                                    ? 'border-cyan-400 bg-cyan-500 text-white shadow-[0_0_14px_rgba(34,211,238,0.35)]'
                                    : 'border-slate-300 bg-slate-700/90'
                                }`}
                              >
                                {activa && (
                                  <svg
                                    className="w-3 h-3 text-white"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={3}
                                      d="M5 13l4 4L19 7"
                                    />
                                  </svg>
                                )}
                              </span>
                              <span className="flex-1 truncate">
                                {sub.nombre}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="glass-card-strong rounded-[22px] p-6 animate-slide-up">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold text-slate-100 mb-3">
                Número de preguntas
              </label>
              <div className="flex flex-wrap gap-2 mb-3">
                {[5, 10, 20, 40].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setCantidad(n)}
                    className={`min-h-12 px-4 py-2 rounded-xl text-sm font-semibold transition-all tap-scale ${
                      cantidad === n
                        ? 'bg-[#007AFF] text-white shadow-md shadow-[#007AFF]/20'
                        : 'bg-slate-700/70 text-slate-200 hover:bg-slate-600/80'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={1}
                max={200}
                value={cantidad}
                onChange={(e) => setCantidad(Number(e.target.value))}
                className="min-h-12 w-full bg-slate-800/80 border border-white/10 text-slate-100 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[#007AFF]/50"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-100 mb-3">
                Duración del examen (minutos)
              </label>
              <div className="flex flex-wrap gap-2 mb-3">
                {[5, 15, 30, 60].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMinutos(m)}
                    className={`min-h-12 px-4 py-2 rounded-xl text-sm font-semibold transition-all tap-scale ${
                      minutos === m
                        ? 'bg-[#007AFF] text-white shadow-md shadow-[#007AFF]/20'
                        : 'bg-slate-700/70 text-slate-200 hover:bg-slate-600/80'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={1}
                max={240}
                value={minutos}
                onChange={(e) => setMinutos(Number(e.target.value))}
                className="min-h-12 w-full bg-slate-800/80 border border-white/10 text-slate-100 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[#007AFF]/50"
              />
            </div>
          </div>
        </section>

        {error && (
          <div className="bg-[#FF3B30]/10 border border-[#FF3B30]/30 text-[#FF3B30] text-sm rounded-2xl p-4 animate-slide-up">
            {error}
          </div>
        )}

        <section
          className="grid gap-4 sm:grid-cols-2"
          aria-label="Elige un modo de práctica"
        >
          <button
            type="button"
            onClick={() => void iniciar('practica')}
            className="interactive-glow group min-h-12 rounded-[22px] border border-emerald-400/20 bg-gradient-to-br from-emerald-500/15 to-cyan-500/10 p-5 text-left transition-all duration-300 hover:-translate-y-1 hover:border-emerald-300/50 hover:shadow-[0_0_24px_rgba(16,185,129,0.2)]"
          >
            <span className="flex items-center gap-3 text-base font-bold text-white">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-400/15 text-emerald-300">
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
                    strokeWidth={2}
                    d="M12 6v12m6-6H6"
                  />
                </svg>
              </span>
              Modo Práctica
            </span>
            <span className="mt-3 block text-sm font-medium text-emerald-200">
              Flashcards, sin tiempo y con feedback inmediato
            </span>
          </button>
          <button
            type="button"
            onClick={() => void iniciar('examen')}
            className="interactive-glow group min-h-12 rounded-[22px] border border-indigo-400/25 bg-gradient-to-br from-indigo-500/20 to-violet-500/10 p-5 text-left transition-all duration-300 hover:-translate-y-1 hover:border-indigo-300/55 hover:shadow-[0_0_24px_rgba(99,102,241,0.25)]"
          >
            <span className="flex items-center gap-3 text-base font-bold text-white">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-400/15 text-indigo-300">
                <svg
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" strokeWidth={2} />
                  <path
                    strokeLinecap="round"
                    strokeWidth={2}
                    d="M12 7v5l3 2"
                  />
                </svg>
              </span>
              Modo Examen
            </span>
            <span className="mt-3 block text-sm font-medium text-indigo-200">
              Cronometrado, revisa tus respuestas al final
            </span>
          </button>
        </section>
      </div>
    );
  }

  if (fase === 'examen' || fase === 'practica') {
    const p = preguntas[indice];
    const minutosRestantes = Math.floor(segundos / 60);
    const segundosRestantes = segundos % 60;
    const respondidas = Object.keys(respuestas).length;

    return (
      <div
        className={
          modoEnfoque
            ? 'focus-mode-scroll fixed inset-0 z-[100] h-[100dvh] overflow-y-auto bg-slate-800 text-slate-100'
            : 'space-y-5 transition-all duration-300'
        }
      >
        <div
          className={
            modoEnfoque
              ? 'mx-auto min-h-[100dvh] w-full max-w-6xl px-4 py-4 pb-[calc(2rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-6'
              : 'space-y-5'
          }
        >
        <div
          className={`${
            modoEnfoque
              ? 'focus-mode-toolbar sticky z-30 mb-6 flex flex-col gap-4 rounded-[22px] border border-white/10 bg-slate-800/95 p-3 shadow-xl backdrop-blur-md sm:flex-row sm:items-center sm:justify-between'
              : 'sticky top-20 z-50 flex items-center justify-between rounded-[22px] border border-white/10 bg-slate-900/95 p-4 shadow-[0_12px_30px_rgba(15,23,42,0.45)] backdrop-blur-md'
          }`}
        >
          <div className="text-sm text-slate-300">
            {modo === 'practica' && (
              <span className="mr-3 font-semibold text-emerald-300">
                Modo práctica · sin tiempo
              </span>
            )}
            Pregunta{' '}
            <span className="font-bold text-slate-100">{indice + 1}</span> de{' '}
            {preguntas.length}
            <span className="mx-3 text-slate-600">·</span>
            {respondidas} respondidas
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {modo === 'examen' && (
              <div
                className={`rounded-lg px-3 py-1.5 font-mono font-bold ${
                  segundos < 60
                    ? 'bg-rose-500/10 text-rose-400'
                    : 'bg-indigo-400/10 text-indigo-300'
                }`}
                aria-label={`Tiempo del examen: ${minutosRestantes} minutos y ${segundosRestantes} segundos`}
              >
                {String(minutosRestantes).padStart(2, '0')}:
                {String(segundosRestantes).padStart(2, '0')}
              </div>
            )}
            <div className={modoEnfoque ? 'contents' : 'hidden'}>
              <Pomodoro compacto />
            </div>
            {modoEnfoque ? (
              <button
                type="button"
                onClick={() => setModoEnfoque(false)}
                className="min-h-12 rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-semibold text-slate-100 transition-colors hover:bg-white/10"
                aria-label="Salir del modo enfoque"
              >
                Salir
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setModoEnfoque(true)}
                className="min-h-11 rounded-xl border border-indigo-300/20 bg-indigo-400/10 px-4 text-sm font-semibold text-indigo-100 transition-all duration-300 hover:border-indigo-300/40 hover:bg-indigo-400/20"
              >
                <span aria-hidden="true">⛶ </span>
                Modo Enfoque
              </button>
            )}
          </div>
        </div>

        <div
          className={`${
            modoEnfoque
              ? 'mx-auto flex min-h-[calc(100dvh-10rem)] w-full max-w-4xl flex-col justify-start gap-6 py-2'
              : ''
          }`}
        >
        <div
          className={`glass-card-strong rounded-[22px] p-5 sm:p-6 md:p-8 ${
            modoEnfoque ? '' : 'mt-6'
          }`}
        >
          <p className="text-white font-medium text-lg leading-relaxed mb-6">
            {p.enunciado}
          </p>

          <PistaBoton key={p.id} pista={p.pista} />

          <div className="space-y-3">
            {[
              { letra: 'A', texto: p.opcionA },
              { letra: 'B', texto: p.opcionB },
              { letra: 'C', texto: p.opcionC },
            ].map((op) => {
              const seleccionada = respuestas[p.id] === op.letra;
              const respondidaEnPractica = modo === 'practica' && seleccionada;
              const opcionCorrectaEnPractica =
                modo === 'practica' &&
                respuestas[p.id] !== undefined &&
                op.letra === p.respuestaCorrecta;
              const opcionIncorrectaEnPractica =
                respondidaEnPractica && op.letra !== p.respuestaCorrecta;
              return (
                <button
                  key={op.letra}
                  onClick={() => responder(op.letra)}
                  disabled={modo === 'practica' && respuestas[p.id] !== undefined}
                  className={`min-h-16 w-full text-left flex items-start gap-4 p-5 sm:p-6 rounded-2xl border transition-all tap-scale ${
                    opcionCorrectaEnPractica
                      ? 'bg-emerald-500/20 border-emerald-500 shadow-[0_0_18px_rgba(16,185,129,0.2)]'
                      : opcionIncorrectaEnPractica
                      ? 'bg-rose-500/20 border-rose-500 shadow-[0_0_18px_rgba(244,63,94,0.18)]'
                      : seleccionada
                      ? 'bg-indigo-500/15 border-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.2)]'
                      : 'bg-white/10 border-white/15 hover:border-indigo-300/50 hover:bg-white/15'
                  }`}
                >
                  <span
                    className={`mt-0.5 w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0 transition-all ${
                      opcionCorrectaEnPractica
                        ? 'bg-emerald-500 text-white'
                        : opcionIncorrectaEnPractica
                        ? 'bg-rose-500 text-white'
                        : seleccionada
                        ? 'bg-indigo-500 text-white'
                        : 'bg-white/15 text-slate-100'
                    }`}
                  >
                    {op.letra}
                  </span>
                  <span className="text-base leading-relaxed text-white md:text-lg">
                    {op.texto}
                  </span>
                </button>
              );
            })}
          </div>
          {modo === 'practica' && respuestas[p.id] !== undefined && (
            <div
              className={`mt-5 rounded-2xl border p-4 animate-slide-up ${
                respuestas[p.id] === p.respuestaCorrecta
                  ? 'border-emerald-400/25 bg-emerald-500/10'
                  : 'border-rose-400/25 bg-rose-500/10'
              }`}
              role="status"
            >
              <p
                className={`font-semibold ${
                  respuestas[p.id] === p.respuestaCorrecta
                    ? 'text-emerald-300'
                    : 'text-rose-300'
                }`}
              >
                {respuestas[p.id] === p.respuestaCorrecta
                  ? '¡Correcto!'
                  : `No exactamente. La respuesta correcta es ${p.respuestaCorrecta}.`}
              </p>
              {p.explicacion && (
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  {p.explicacion}
                </p>
              )}
              {p.leccionId && (
                <Link
                  href={`/subarea/${p.subareaSlug}/${p.leccionId}`}
                  className="mt-4 inline-flex min-h-11 items-center rounded-xl border border-indigo-300/25 bg-indigo-400/10 px-4 text-sm font-semibold text-indigo-100 transition-[transform,background-color] duration-150 hover:bg-indigo-400/20 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-300"
                >
                  📖 Ver lección relacionada
                </Link>
              )}
              {respuestas[p.id] !== p.respuestaCorrecta && (
                <button
                  type="button"
                  onClick={() => abrirEstudioError(p)}
                  className="mt-4 inline-flex min-h-12 items-center rounded-xl border border-violet-300/25 bg-violet-400/10 px-4 text-sm font-semibold text-violet-100 transition-[transform,background-color] duration-150 hover:bg-violet-400/20 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-300"
                >
                  ✍️ Anotar en la lección
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
          <button
            onClick={anterior}
            disabled={indice === 0}
            className="min-h-12 px-5 py-3 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 text-slate-200 text-sm font-medium disabled:opacity-40 hover:bg-white/10 tap-scale"
          >
            ← Anterior
          </button>
          {modo === 'examen' && (
            <button
              onClick={terminar}
              className="min-h-12 px-5 py-3 rounded-2xl bg-rose-500/10 text-rose-300 text-sm font-semibold hover:bg-rose-500/15 tap-scale"
            >
              Terminar
            </button>
          )}
          <button
            onClick={siguiente}
            disabled={modo === 'practica' && respuestas[p.id] === undefined}
            className="interactive-glow min-h-12 px-5 py-3 rounded-2xl bg-gradient-to-r from-indigo-500 to-violet-500 text-white text-sm font-semibold hover:brightness-110 tap-scale shadow-md shadow-indigo-500/20 transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {indice === preguntas.length - 1
              ? modo === 'practica'
                ? 'Terminar práctica'
                : 'Finalizar'
              : 'Siguiente →'}
          </button>
        </div>
        </div>
        </div>
        {estudioError && (
          <EstudioErrorModal
            isOpen
            pregunta={estudioError.pregunta}
            leccion={estudioError.leccion}
            onClose={() => setEstudioError(null)}
          />
        )}
      </div>
    );
  }

  const correctas = preguntas.filter(
    (p) => respuestas[p.id] === p.respuestaCorrecta
  ).length;
  const porcentaje = Math.round((correctas / preguntas.length) * 100);
  const aprobado = porcentaje >= 60;

  return (
    <div className="space-y-6">
      <LogroModal
        abierto={mostrarCelebracion}
        titulo={
          modo === 'practica'
            ? '¡Práctica completada!'
            : '¡Simulacro completado!'
        }
        mensaje="Llegaste hasta el final. Cada práctica te ayuda a reconocer lo que ya dominas y lo que puedes reforzar."
        detalle={detalleCelebracion}
        textoBoton="Revisar mi resultado"
        onClose={() => setMostrarCelebracion(false)}
      />
      <div className="glass-card-strong rounded-[22px] p-8 text-center animate-slide-up">
        <p className="text-xs font-semibold text-slate-300 uppercase tracking-widest mb-4">
          Resultado final
        </p>
        <p className="text-6xl font-bold text-white mb-2 tracking-tight">
          {correctas}
          <span className="text-slate-400">/{preguntas.length}</span>
        </p>
        <p
          className={`text-3xl font-bold ${
            aprobado ? 'text-emerald-400' : 'text-rose-400'
          }`}
        >
          {porcentaje}%
        </p>
        <p className="text-sm text-slate-300 mt-4">
          {aprobado
            ? '¡Excelente trabajo! Sigue así.'
            : 'Necesitas más práctica. Repasa las subáreas débiles.'}
        </p>
      </div>

      <div className="space-y-4">
        <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-wide px-1">
          Revisión detallada
        </h2>
        {preguntas.map((p, i) => {
          const respuesta = respuestas[p.id];
          const esCorrecta = respuesta === p.respuestaCorrecta;

          return (
            <div
              key={p.id}
              className={`glass-card-strong rounded-[22px] p-5 border-l-4 ${
                esCorrecta ? 'border-[#34C759]' : 'border-[#FF3B30]'
              }`}
            >
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xs font-mono text-slate-400">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span
                  className={`text-xs font-semibold px-2 py-0.5 rounded-md ${
                    esCorrecta
                      ? 'bg-[#34C759]/10 text-[#34C759]'
                      : 'bg-[#FF3B30]/10 text-[#FF3B30]'
                  }`}
                >
                  {esCorrecta ? 'Correcta' : 'Incorrecta'}
                </span>
              </div>
              <p className="text-white font-medium mb-3 leading-snug">
                {p.enunciado}
              </p>
              <div className="space-y-1 text-sm mb-3">
                <p className="text-slate-300">
                  Tu respuesta:{' '}
                  <span
                    className={`font-bold ${
                      esCorrecta ? 'text-[#34C759]' : 'text-[#FF3B30]'
                    }`}
                  >
                    {respuesta || '—'}
                  </span>
                </p>
                {!esCorrecta && (
                  <p className="text-slate-300">
                    Correcta:{' '}
                    <span className="font-bold text-[#34C759]">
                      {p.respuestaCorrecta}
                    </span>
                  </p>
                )}
              </div>
              {p.explicacion && (
                <div className="pt-3 border-t border-black/5">
                  <p className="text-xs font-semibold text-slate-300 uppercase tracking-wide mb-1">
                    Explicación
                  </p>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {p.explicacion}
                  </p>
                </div>
              )}
              {!esCorrecta && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {p.leccionId && (
                    <Link
                      href={`/subarea/${p.subareaSlug}/${p.leccionId}`}
                      className="inline-flex min-h-11 items-center rounded-xl border border-indigo-300/25 bg-indigo-400/10 px-4 text-sm font-semibold text-indigo-100 transition-[transform,background-color] duration-150 hover:bg-indigo-400/20 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-300"
                    >
                      📖 Ver lección relacionada
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => abrirEstudioError(p)}
                    className="inline-flex min-h-12 items-center rounded-xl border border-violet-300/25 bg-violet-400/10 px-4 text-sm font-semibold text-violet-100 transition-[transform,background-color] duration-150 hover:bg-violet-400/20 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-300"
                  >
                    ✍️ Anotar en la lección
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex gap-3 justify-center pt-4">
        <button
          onClick={reiniciar}
          className="interactive-glow min-h-12 bg-gradient-to-r from-indigo-500 to-violet-500 hover:brightness-110 text-white font-semibold px-8 py-3.5 rounded-2xl tap-scale shadow-md shadow-indigo-500/20 transition-all duration-300"
        >
          Nuevo simulador
        </button>
        <Link
          href="/"
          className="min-h-12 px-8 py-3.5 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 text-slate-200 font-medium hover:bg-white/10 tap-scale"
        >
          Volver al inicio
        </Link>
      </div>
      {estudioError && (
        <EstudioErrorModal
          isOpen
          pregunta={estudioError.pregunta}
          leccion={estudioError.leccion}
          onClose={() => setEstudioError(null)}
        />
      )}
    </div>
  );
}