'use client';

import { useState, useEffect, useRef, useCallback, useId } from 'react';
import Link from 'next/link';
import { obtenerPreguntasAleatorias, obtenerPreguntasPorIds } from '@/app/actions/simulador';
import { guardarIntento } from '@/lib/progreso';
import { registrarRespuestaSR } from '@/lib/repaso-espaciado';
import LogroModal from '@/components/LogroModal';
import Pomodoro from '@/components/Pomodoro';
import EstudioErrorModal, {
  type EstudioErrorLeccion,
  type EstudioErrorPregunta,
} from '@/components/EstudioErrorModal';
import PistaBoton from '@/components/PistaBoton';
import OpcionRespuesta, { type EstadoOpcion } from '@/components/OpcionRespuesta';
import { EtiquetaResultado, Retroalimentacion } from '@/components/Retroalimentacion';
import PanelLeccion, { type SolicitudLeccion } from '@/components/leccion/PanelLeccion';
import PantallaResultados from '@/components/resultados/PantallaResultados';
import type { PreguntaResultado } from '@/lib/resultados';

type Subarea = { id: number; nombre: string; slug: string; totalReactivos?: number | null };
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

/**
 * Sesión en curso guardada en sessionStorage: si se recarga la página o se
 * vuelve con Atrás, continúa donde iba.
 */
const CLAVE_SESION = 'egel-study-platform:simulador:sesion';

type SesionGuardada = {
  version: 1;
  fase: Exclude<Fase, 'config'>;
  modo: Modo;
  preguntas: Pregunta[];
  indice: number;
  respuestas: Record<number, string>;
  /** Momento (ms) en que se acaba el tiempo del examen */
  finEn: number | null;
  /** Identificador de la sesión (para el historial de resultados) */
  sesionId?: string;
  subareasSel: number[];
  cantidad: number;
  minutos: number;
};

function leerSesionGuardada(): SesionGuardada | null {
  try {
    const datos = JSON.parse(window.sessionStorage.getItem(CLAVE_SESION) ?? 'null');
    if (
      !datos ||
      datos.version !== 1 ||
      !['practica', 'examen', 'resultado'].includes(datos.fase) ||
      !Array.isArray(datos.preguntas) ||
      datos.preguntas.length === 0 ||
      typeof datos.respuestas !== 'object'
    ) {
      return null;
    }
    return datos as SesionGuardada;
  } catch {
    return null;
  }
}

function segundosHasta(finEn: number) {
  return Math.max(0, Math.round((finEn - Date.now()) / 1000));
}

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
  const [finEn, setFinEn] = useState<number | null>(null);
  const [sesionId, setSesionId] = useState('');
  const [panelLeccion, setPanelLeccion] = useState<SolicitudLeccion | null>(null);
  const [mostrarCelebracion, setMostrarCelebracion] = useState(false);
  const [detalleCelebracion, setDetalleCelebracion] = useState('');
  const [modoEnfoque, setModoEnfoque] = useState(false);
  const intervaloRef = useRef<NodeJS.Timeout | null>(null);
  const preguntasRef = useRef<Pregunta[]>([]);
  const respuestasRef = useRef<Record<number, string>>({});
  const finalizadoRef = useRef(false);
  const inicioAutomaticoRef = useRef(false);
  const sesionRestauradaRef = useRef(false);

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
    async (
      modoElegido: Modo,
      subareasElegidas: number[] = subareasSel,
      /** Practicar solo estas preguntas (las de un tema del temario) */
      preguntaIds?: number[]
    ) => {
      setError(null);
      if (!preguntaIds && subareasElegidas.length === 0) {
        setError('Selecciona al menos una subárea');
        return;
      }

      const resultado = preguntaIds
        ? await obtenerPreguntasPorIds(preguntaIds)
        : await obtenerPreguntasAleatorias(subareasElegidas, cantidad);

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
      setFinEn(modoElegido === 'examen' ? Date.now() + minutos * 60 * 1000 : null);
      setModo(modoElegido);
      finalizadoRef.current = false;
      setMostrarCelebracion(false);
      setSesionId(`simulador-${Date.now()}`);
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
        if (valorGuardado === null) {
          // Sin práctica nueva pendiente: retoma la sesión guardada, si hay
          // (solo una vez: este efecto se repite al cambiar la configuración).
          if (sesionRestauradaRef.current) return;
          const sesion = leerSesionGuardada();
          sesionRestauradaRef.current = true;
          if (!sesion) return;
          preguntasRef.current = sesion.preguntas;
          respuestasRef.current = sesion.respuestas;
          finalizadoRef.current = sesion.fase === 'resultado';
          setPreguntas(sesion.preguntas);
          setRespuestas(sesion.respuestas);
          setIndice(Math.min(sesion.indice, sesion.preguntas.length - 1));
          setModo(sesion.modo);
          setSubareasSel(sesion.subareasSel ?? []);
          setCantidad(sesion.cantidad ?? 10);
          setMinutos(sesion.minutos ?? 15);
          setFinEn(sesion.finEn);
          setSesionId(sesion.sesionId ?? `simulador-${Date.now()}`);
          if (sesion.finEn) setSegundos(segundosHasta(sesion.finEn));
          setFase(sesion.fase);
          return;
        }
        window.localStorage.removeItem('practica-pendiente');
        sesionRestauradaRef.current = true;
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
      const preguntasSolicitadas =
        'preguntas' in practicaPendiente && Array.isArray(practicaPendiente.preguntas)
          ? practicaPendiente.preguntas.filter(
              (id): id is number => typeof id === 'number' && Number.isSafeInteger(id) && id > 0
            )
          : [];
      if (preguntasSolicitadas.length > 0) {
        if (practicaPendiente.iniciar && !inicioAutomaticoRef.current) {
          inicioAutomaticoRef.current = true;
          await iniciar('practica', [], preguntasSolicitadas);
        }
        return;
      }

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

    function actualizarTiempo() {
      if (finEn === null) return;
      const restantes = segundosHasta(finEn);
      setSegundos(restantes);
      if (restantes <= 0) terminar();
    }

    // El tiempo sale de la hora de fin: sigue siendo exacto tras recargar.
    actualizarTiempo();
    intervaloRef.current = setInterval(actualizarTiempo, 1000);

    return () => {
      if (intervaloRef.current) clearInterval(intervaloRef.current);
    };
  }, [fase, finEn, terminar]);

  // Guarda la sesión en sessionStorage (o la borra al volver a la configuración).
  useEffect(() => {
    // Hasta intentar recuperar la sesión guardada, no la sobrescribe.
    if (!sesionRestauradaRef.current) return;
    try {
      if (fase === 'config' || preguntas.length === 0) {
        window.sessionStorage.removeItem(CLAVE_SESION);
        return;
      }
      const sesion: SesionGuardada = {
        version: 1,
        fase,
        modo,
        preguntas,
        indice,
        respuestas,
        finEn,
        sesionId,
        subareasSel,
        cantidad,
        minutos,
      };
      window.sessionStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
    } catch {
      // Sin almacenamiento disponible la sesión simplemente no se recupera.
    }
  }, [fase, modo, preguntas, indice, respuestas, finEn, sesionId, subareasSel, cantidad, minutos]);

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

  function verLeccion(pregunta: Pregunta) {
    setPanelLeccion({
      leccionId: pregunta.leccionId,
      subareaSlug: pregunta.subareaSlug,
      texto: pregunta.enunciado,
    });
  }

  const panel = panelLeccion && (
    <PanelLeccion solicitud={panelLeccion} onClose={() => setPanelLeccion(null)} />
  );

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
      <div className="space-y-5">
        {hayPreseleccion && (
          <div className="card border-l-4 border-l-accent p-5">
            <p className="text-sm leading-relaxed text-ink-muted">
              Ya seleccionamos las subáreas por ti. Puedes ajustar la cantidad
              de preguntas y el tiempo antes de comenzar.
            </p>
          </div>
        )}

        <section className="card p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-ink">Subáreas a incluir</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={seleccionarTodas}
                className="btn btn-ghost text-accent-ink"
              >
                Seleccionar todo
              </button>
              {subareasSel.length > 0 && (
                <button
                  type="button"
                  onClick={limpiarSeleccion}
                  className="btn btn-ghost"
                >
                  Limpiar
                </button>
              )}
            </div>
          </div>

          <div className="space-y-6">
            {estructura.map((seccion) => (
              <div key={seccion.id}>
                <p className="eyebrow mb-3">{seccion.nombre}</p>
                <div className="space-y-4">
                  {seccion.areas.map((area) => (
                    <div key={area.id}>
                      <p className="mb-2 text-sm font-semibold text-ink">
                        {area.nombre}
                      </p>
                      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                        {area.subareas.map((sub) => {
                          const activa = subareasSel.includes(sub.id);
                          return (
                            <label
                              key={sub.id}
                              className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-card border px-3.5 py-3 text-base transition-colors ${
                                activa
                                  ? 'border-accent bg-accent-soft font-medium text-ink'
                                  : 'border-line bg-surface text-ink-muted hover:border-line-strong hover:bg-surface-muted'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={activa}
                                onChange={() => toggleSubarea(sub.id)}
                                className="peer sr-only"
                              />
                              <span
                                className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md border-[1.5px] transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent ${
                                  activa
                                    ? 'border-accent bg-accent text-on-accent'
                                    : 'border-line-strong bg-surface'
                                }`}
                              >
                                {activa && (
                                  <svg
                                    className="h-3 w-3"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                    aria-hidden="true"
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

        <section className="card p-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <SelectorNumero
              etiqueta="Número de preguntas"
              opciones={[5, 10, 20, 40]}
              valor={cantidad}
              max={200}
              onChange={setCantidad}
            />
            <SelectorNumero
              etiqueta="Duración del examen (minutos)"
              opciones={[5, 15, 30, 60]}
              valor={minutos}
              max={240}
              onChange={setMinutos}
            />
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="rounded-card border border-danger/30 bg-danger-soft p-4 text-sm font-medium text-danger"
          >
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
            className="card card-interactive min-h-12 p-5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <span className="flex items-center gap-3 text-base font-semibold text-ink">
              <span className="grid h-10 w-10 place-items-center rounded-card bg-success-soft text-success">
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
            <span className="mt-3 block text-sm text-ink-muted">
              Flashcards, sin tiempo y con feedback inmediato
            </span>
          </button>
          <button
            type="button"
            onClick={() => void iniciar('examen')}
            className="card card-interactive min-h-12 p-5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <span className="flex items-center gap-3 text-base font-semibold text-ink">
              <span className="grid h-10 w-10 place-items-center rounded-card bg-accent-soft text-accent-ink">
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
            <span className="mt-3 block text-sm text-ink-muted">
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
    const respuestaActual = respuestas[p.id];
    const yaRespondidaEnPractica =
      modo === 'practica' && respuestaActual !== undefined;

    function estadoDe(letra: string): EstadoOpcion {
      if (yaRespondidaEnPractica) {
        if (letra === p.respuestaCorrecta) return 'correcta';
        if (letra === respuestaActual) return 'incorrecta';
        return 'atenuada';
      }
      return respuestaActual === letra ? 'seleccionada' : 'normal';
    }

    return (
      <div
        className={
          modoEnfoque
            ? 'focus-mode-scroll fixed inset-0 z-[100] h-[100dvh] overflow-y-auto bg-canvas text-ink'
            : 'space-y-5'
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
            className={`card ${
              modoEnfoque
                ? 'focus-mode-toolbar sticky z-30 mb-6 flex flex-col gap-4 p-3 sm:flex-row sm:items-center sm:justify-between'
                : 'sticky top-20 z-30 flex flex-wrap items-center justify-between gap-3 p-4'
            }`}
          >
            <div className="text-sm text-ink-muted">
              {modo === 'practica' && (
                <span className="mr-3 font-semibold text-success">
                  Modo práctica · sin tiempo
                </span>
              )}
              Pregunta{' '}
              <span className="font-semibold tabular-nums text-ink">
                {indice + 1}
              </span>{' '}
              de {preguntas.length}
              <span className="mx-3 text-line-strong" aria-hidden="true">
                ·
              </span>
              {respondidas} respondidas
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              {modo === 'examen' && (
                <div
                  className={`rounded-lg px-3 py-1.5 font-mono font-semibold tabular-nums ${
                    segundos < 60
                      ? 'bg-danger-soft text-danger'
                      : 'bg-accent-soft text-accent-ink'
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
                  className="btn btn-secondary min-h-12"
                  aria-label="Salir del modo enfoque"
                >
                  Salir
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setModoEnfoque(true)}
                  className="btn btn-secondary"
                >
                  <span aria-hidden="true">⛶</span>
                  Modo Enfoque
                </button>
              )}
            </div>
          </div>

          <div
            className={
              modoEnfoque
                ? 'mx-auto flex min-h-[calc(100dvh-10rem)] w-full max-w-4xl flex-col justify-start gap-6 py-2'
                : 'space-y-5'
            }
          >
            <div className="card p-5 sm:p-6 md:p-8">
              <p className="mb-6 text-lg font-medium leading-relaxed text-ink">
                {p.enunciado}
              </p>

              <PistaBoton key={p.id} pista={p.pista} />

              <div className="space-y-3">
                {[
                  { letra: 'A', texto: p.opcionA },
                  { letra: 'B', texto: p.opcionB },
                  { letra: 'C', texto: p.opcionC },
                ].map((op) => (
                  <OpcionRespuesta
                    key={op.letra}
                    letra={op.letra}
                    texto={op.texto}
                    estado={estadoDe(op.letra)}
                    disabled={yaRespondidaEnPractica}
                    onClick={() => responder(op.letra)}
                  />
                ))}
              </div>

              {yaRespondidaEnPractica && (
                <Retroalimentacion
                  correcta={respuestaActual === p.respuestaCorrecta}
                  respuestaCorrecta={p.respuestaCorrecta}
                  explicacion={p.explicacion}
                  onVerLeccion={() => verLeccion(p)}
                  onAnotar={() => abrirEstudioError(p)}
                />
              )}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
              <button
                type="button"
                onClick={anterior}
                disabled={indice === 0}
                className="btn btn-secondary min-h-12"
              >
                ← Anterior
              </button>
              {modo === 'examen' && (
                <button
                  type="button"
                  onClick={terminar}
                  className="btn btn-ghost min-h-12 text-danger"
                >
                  Terminar
                </button>
              )}
              <button
                type="button"
                onClick={siguiente}
                disabled={modo === 'practica' && respuestaActual === undefined}
                className="btn btn-primary min-h-12 px-6"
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
        {panel}
      </div>
    );
  }

  const subareaPorId = new Map(
    estructura.flatMap((seccion) =>
      seccion.areas.flatMap((area) => area.subareas.map((sub) => [sub.id, sub] as const))
    )
  );
  const preguntasResultado: PreguntaResultado[] = preguntas.map((pregunta) => {
    const subarea = pregunta.subareaId ? subareaPorId.get(pregunta.subareaId) : undefined;
    return {
      ...pregunta,
      subareaNombre: subarea?.nombre ?? pregunta.subareaSlug,
      subareaPeso: subarea?.totalReactivos ?? null,
    };
  });

  /** Nueva sesión en modo práctica solo con las preguntas falladas. */
  function repasarFalladas(falladas: PreguntaResultado[]) {
    const ids = new Set(falladas.map((pregunta) => pregunta.id));
    const seleccion = preguntas.filter((pregunta) => ids.has(pregunta.id));
    if (seleccion.length === 0) return;
    preguntasRef.current = seleccion;
    respuestasRef.current = {};
    finalizadoRef.current = false;
    setPreguntas(seleccion);
    setRespuestas({});
    setIndice(0);
    setModo('practica');
    setFinEn(null);
    setMostrarCelebracion(false);
    setSesionId(`simulador-${Date.now()}`);
    setFase('practica');
    window.scrollTo({ top: 0 });
  }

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
      <PantallaResultados
        key={sesionId}
        sesionId={sesionId}
        modo={modo}
        preguntas={preguntasResultado}
        respuestas={respuestas}
        onRepasarFalladas={repasarFalladas}
        onNuevaSesion={reiniciar}
      >
      <details className="group card p-5">
        <summary className="cursor-pointer list-none font-semibold text-ink">
          <span className="mr-2 inline-block text-ink-muted transition-transform group-open:rotate-90" aria-hidden="true">›</span>
          Revisión detallada de todas las preguntas
        </summary>
      <div className="mt-5 space-y-4">
        {preguntas.map((p, i) => {
          const respuesta = respuestas[p.id];
          const esCorrecta = respuesta === p.respuestaCorrecta;

          return (
            <div
              key={p.id}
              className={`card border-l-4 p-5 ${
                esCorrecta ? 'border-l-success' : 'border-l-danger'
              }`}
            >
              <div className="mb-3 flex items-center gap-2">
                <span className="font-mono text-xs text-ink-subtle">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <EtiquetaResultado correcta={esCorrecta} />
              </div>
              <p className="mb-3 font-medium leading-snug text-ink">
                {p.enunciado}
              </p>
              <div className="mb-3 space-y-1 text-sm">
                <p className="text-ink-muted">
                  Tu respuesta:{' '}
                  <span
                    className={`font-semibold ${
                      esCorrecta ? 'text-success' : 'text-danger'
                    }`}
                  >
                    {respuesta || '—'}
                  </span>
                </p>
                {!esCorrecta && (
                  <p className="text-ink-muted">
                    Correcta:{' '}
                    <span className="font-semibold text-success">
                      {p.respuestaCorrecta}
                    </span>
                  </p>
                )}
              </div>
              {p.explicacion && (
                <div className="border-t border-line pt-3">
                  <p className="eyebrow mb-1">Explicación</p>
                  <p className="text-sm leading-relaxed text-ink-muted">
                    {p.explicacion}
                  </p>
                </div>
              )}
              {!esCorrecta && (
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => verLeccion(p)}
                    className="btn btn-secondary"
                  >
                    <span aria-hidden="true">📖</span>
                    Ver lección relacionada
                  </button>
                  <button
                    type="button"
                    onClick={() => abrirEstudioError(p)}
                    className="btn btn-secondary"
                  >
                    <span aria-hidden="true">✍️</span>
                    Anotar en la lección
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      </details>
      </PantallaResultados>
      <div className="flex justify-center">
        <Link href="/" className="btn btn-ghost min-h-12">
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
      {panel}
    </div>
  );
}

function SelectorNumero({
  etiqueta,
  opciones,
  valor,
  max,
  onChange,
}: {
  etiqueta: string;
  opciones: number[];
  valor: number;
  max: number;
  onChange: (valor: number) => void;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-3 block text-sm font-semibold text-ink">
        {etiqueta}
      </label>
      <div className="mb-3 flex flex-wrap gap-2">
        {opciones.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            aria-pressed={valor === n}
            className={`btn min-w-14 ${
              valor === n ? 'btn-primary' : 'btn-secondary'
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      <input
        id={id}
        type="number"
        min={1}
        max={max}
        value={valor}
        onChange={(e) => onChange(Number(e.target.value))}
        className="min-h-12 w-full rounded-card border border-line bg-surface px-4 py-3 text-base text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
      />
    </div>
  );
}
