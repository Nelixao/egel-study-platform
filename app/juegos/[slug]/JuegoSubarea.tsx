'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useAnimate,
  useReducedMotion,
  type Transition,
} from 'framer-motion';
import {
  ArrowLeft,
  Binary,
  ChevronDown,
  ChevronUp,
  CircleCheck,
  CircleX,
  CircuitBoard,
  Cpu,
  Database,
  ListOrdered,
  Network,
  Puzzle,
  RotateCcw,
  Star,
  Trophy,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import {
  obtenerParesParaJuego,
  type ParConcepto,
} from '@/app/actions/juegos';
import { guardarIntento } from '@/lib/progreso';
import { secuenciasPorSubarea } from './secuencias';

type Juego = 'emparejar' | 'ordenar';

const JUEGOS: {
  id: Juego;
  titulo: string;
  descripcion: string;
  Icono: LucideIcon;
  activo: string;
  icono: string;
}[] = [
  {
    id: 'emparejar',
    titulo: 'Empareja Conceptos',
    descripcion: 'Une cada término con su descripción',
    Icono: Puzzle,
    activo: 'border-accent bg-accent-soft',
    icono: 'bg-accent-soft text-accent-ink',
  },
  {
    id: 'ordenar',
    titulo: 'Ordenar Conceptos',
    descripcion: 'Procesos y secuencias paso a paso',
    Icono: ListOrdered,
    activo: 'border-warning bg-warning-soft',
    icono: 'bg-warning-soft text-warning',
  },
];

export default function JuegoSubarea({
  slug,
  nombre,
  area,
}: {
  slug: string;
  nombre: string;
  area: string;
}) {
  const [juego, setJuego] = useState<Juego | null>(null);

  return (
    <main className="min-h-screen bg-canvas">
      <div className="mx-auto max-w-4xl px-5 py-8 sm:px-7 md:py-12">
        <Link
          href="/juegos"
          className="inline-flex min-h-12 items-center gap-2 rounded-card px-3 text-sm font-medium text-accent-ink transition-colors hover:text-accent-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          Todas las subáreas
        </Link>

        <header className="mb-7 mt-5">
          <p className="eyebrow">{area}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink md:text-4xl">{nombre}</h1>
        </header>

        <div role="tablist" aria-label="Tipo de juego" className="grid gap-3 sm:grid-cols-2">
          {JUEGOS.map(({ id, titulo, descripcion, Icono, activo, icono }) => {
            const seleccionado = juego === id;
            return (
              <button
                key={id}
                id={`tab-${id}`}
                type="button"
                role="tab"
                aria-selected={seleccionado}
                aria-controls="panel-juego"
                onClick={() => setJuego(id)}
                className={`group flex min-h-[96px] items-center gap-4 rounded-card border-[1.5px] px-5 py-4 text-left transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${seleccionado ? activo : 'border-line bg-surface hover:border-line-strong hover:bg-surface-muted'}`}
              >
                <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-card ${icono}`}>
                  <Icono aria-hidden="true" className="h-8 w-8" strokeWidth={1.75} />
                </span>
                <span>
                  <span className="block text-base font-semibold text-ink">{titulo}</span>
                  <span className="mt-1 block text-sm text-ink-muted">{descripcion}</span>
                </span>
              </button>
            );
          })}
        </div>

        <section
          id="panel-juego"
          role="tabpanel"
          aria-labelledby={juego ? `tab-${juego}` : undefined}
          className="mt-6"
        >
          {juego === 'emparejar' && <JuegoEmparejar key={`${slug}-emparejar`} slug={slug} />}
          {juego === 'ordenar' && <JuegoOrdenar key={`${slug}-ordenar`} slug={slug} />}
          {juego === null && (
            <div className="card flex flex-col items-center p-7 text-center sm:p-9">
              <Puzzle aria-hidden="true" className="h-14 w-14 text-ink-subtle" strokeWidth={1.5} />
              <p className="mt-4 text-sm leading-6 text-ink-muted">
                Elige un juego para empezar a practicar en esta subárea.
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

/* ------------------------------------------------------------------ */
/* Empareja Conceptos                                                  */
/* ------------------------------------------------------------------ */

const ICONOS_CONCEPTO: { Icono: LucideIcon; color: string }[] = [
  { Icono: Cpu, color: 'bg-area-hardware-soft text-area-hardware' },
  { Icono: Zap, color: 'bg-warning-soft text-warning' },
  { Icono: Network, color: 'bg-area-redes-soft text-area-redes' },
  { Icono: Database, color: 'bg-area-lenguaje-soft text-area-lenguaje' },
  { Icono: Binary, color: 'bg-area-software-soft text-area-software' },
  { Icono: CircuitBoard, color: 'bg-accent-soft text-accent-ink' },
];

type Seleccion = { lado: 'concepto' | 'descripcion'; id: number };

function barajar<T>(lista: T[]): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

const DURACION_BRILLO_MS = 650;

function JuegoEmparejar({ slug }: { slug: string }) {
  const [ronda, setRonda] = useState<{
    pares: ParConcepto[];
    descripciones: ParConcepto[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [seleccion, setSeleccion] = useState<Seleccion | null>(null);
  const [brillando, setBrillando] = useState<number | null>(null);
  const [resueltos, setResueltos] = useState<Set<number>>(() => new Set());
  const [fallo, setFallo] = useState<{ concepto: number; descripcion: number; n: number } | null>(null);
  const [errores, setErrores] = useState(0);
  const conErrores = useRef<Set<number>>(new Set());
  const reducirMovimiento = useReducedMotion();

  const cargarRonda = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const resultado = await obtenerParesParaJuego(slug);
      if ('error' in resultado) {
        setError(resultado.error);
      } else {
        setRonda({
          pares: barajar(resultado.pares),
          descripciones: barajar(resultado.pares),
        });
        setResueltos(new Set());
        setSeleccion(null);
        setBrillando(null);
        setFallo(null);
        setErrores(0);
        conErrores.current = new Set();
      }
    } catch {
      setError('No fue posible cargar los conceptos. Inténtalo de nuevo.');
    } finally {
      setCargando(false);
    }
  }, [slug]);

  useEffect(() => {
    // Carga inicial de la ronda desde el servidor.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void cargarRonda();
  }, [cargarRonda]);

  useEffect(() => {
    if (brillando === null) return;
    const t = window.setTimeout(() => {
      setResueltos((actuales) => new Set(actuales).add(brillando));
      setBrillando(null);
    }, reducirMovimiento ? 150 : DURACION_BRILLO_MS);
    return () => window.clearTimeout(t);
  }, [brillando, reducirMovimiento]);

  const total = ronda?.pares.length ?? 0;
  const terminado = ronda !== null && resueltos.size === total;

  function elegir(lado: Seleccion['lado'], id: number) {
    if (brillando !== null || resueltos.has(id)) return;

    if (!seleccion || seleccion.lado === lado) {
      // Primer clic, o cambio de elección dentro de la misma columna.
      setSeleccion(seleccion?.lado === lado && seleccion.id === id ? null : { lado, id });
      return;
    }

    const idConcepto = lado === 'concepto' ? id : seleccion.id;
    setSeleccion(null);

    if (seleccion.id === id) {
      setBrillando(id);
      guardarIntento({
        subareaSlug: slug,
        preguntaId: id,
        correcta: !conErrores.current.has(id),
        fecha: new Date().toISOString(),
      });
    } else {
      conErrores.current.add(idConcepto);
      setErrores((n) => n + 1);
      setFallo((anterior) => ({
        concepto: idConcepto,
        descripcion: lado === 'descripcion' ? id : seleccion.id,
        n: (anterior?.n ?? 0) + 1,
      }));
    }
  }

  if (cargando && !ronda) {
    return (
      <div className="card flex flex-col items-center gap-4 p-10 text-center text-sm text-ink-muted" role="status">
        <motion.span
          animate={reducirMovimiento ? undefined : { rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1.4, ease: 'linear' }}
          className="inline-flex"
        >
          <Puzzle aria-hidden="true" className="h-10 w-10 text-accent-ink" />
        </motion.span>
        Preparando conceptos…
      </div>
    );
  }

  if (error || !ronda) {
    return (
      <div className="card p-6 text-center" role="alert">
        <p className="text-sm text-danger">{error ?? 'No fue posible cargar los conceptos.'}</p>
        <button
          type="button"
          onClick={() => void cargarRonda()}
          className="btn btn-primary mt-4 min-h-12"
        >
          Reintentar
        </button>
      </div>
    );
  }

  if (terminado) {
    const estrellas = errores === 0 ? 3 : errores <= 2 ? 2 : 1;
    return (
      <motion.section
        aria-labelledby="resultado-emparejar"
        initial={reducirMovimiento ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        className="card flex flex-col items-center p-8 text-center sm:p-10"
      >
        <motion.span
          initial={reducirMovimiento ? false : { rotate: -12, scale: 0.6 }}
          animate={{ rotate: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 12, delay: 0.1 }}
          className="grid h-24 w-24 place-items-center rounded-full bg-warning-soft text-warning"
        >
          <Trophy aria-hidden="true" className="h-12 w-12" strokeWidth={1.75} />
        </motion.span>
        <div className="mt-5 flex gap-2" aria-label={`${estrellas} de 3 estrellas`}>
          {[1, 2, 3].map((i) => (
            <motion.span
              key={i}
              initial={reducirMovimiento ? false : { opacity: 0, y: 8, scale: 0.5 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 0.25 + i * 0.12, type: 'spring', stiffness: 400, damping: 15 }}
            >
              <Star
                aria-hidden="true"
                className={`h-9 w-9 ${i <= estrellas ? 'fill-warning text-warning' : 'text-line-strong'}`}
              />
            </motion.span>
          ))}
        </div>
        <h2 id="resultado-emparejar" className="mt-5 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          {errores === 0 ? '¡Perfecto, sin errores!' : '¡Todos los pares encontrados!'}
        </h2>
        <p className="mt-2 text-sm text-ink-muted">
          {total} pares · {errores} {errores === 1 ? 'intento fallido' : 'intentos fallidos'}
        </p>
        <p className="mt-1 text-xs text-ink-subtle">Tus aciertos ya cuentan para el progreso de esta subárea.</p>
        <button
          type="button"
          onClick={() => void cargarRonda()}
          disabled={cargando}
          className="btn btn-primary mt-7 min-h-14 px-6"
        >
          <RotateCcw aria-hidden="true" className="h-4 w-4" />
          {cargando ? 'Cargando…' : 'Jugar otra ronda'}
        </button>
      </motion.section>
    );
  }

  const iconoDe = new Map(
    ronda.pares.map((par, i) => [par.id, ICONOS_CONCEPTO[i % ICONOS_CONCEPTO.length]])
  );

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-4">
        <p className="text-sm text-ink-muted">
          Toca un concepto y luego su descripción.
        </p>
        <p className="shrink-0 text-sm font-semibold tabular-nums text-ink">
          {resueltos.size + (brillando !== null ? 1 : 0)} / {total} pares
        </p>
      </div>
      <div
        className="progress-track mb-6"
        role="progressbar"
        aria-label="Pares encontrados"
        aria-valuenow={resueltos.size}
        aria-valuemin={0}
        aria-valuemax={total}
      >
        <motion.div
          className="h-full rounded-full bg-success"
          animate={{ width: `${(resueltos.size / total) * 100}%` }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        />
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {brillando !== null ? '¡Par correcto!' : fallo ? 'Ese par no coincide.' : ''}
      </p>

      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 sm:gap-5">
        <ColumnaTarjetas titulo="Conceptos">
          {ronda.pares.map((par) =>
            resueltos.has(par.id) ? null : (
              <TarjetaEmparejar
                key={par.id}
                seleccionada={seleccion?.lado === 'concepto' && seleccion.id === par.id}
                brillando={brillando === par.id}
                sacudir={fallo?.concepto === par.id ? fallo.n : 0}
                onClick={() => elegir('concepto', par.id)}
                reducirMovimiento={Boolean(reducirMovimiento)}
              >
                {(() => {
                  const { Icono, color } = iconoDe.get(par.id)!;
                  return (
                    <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl sm:h-12 sm:w-12 ${color}`}>
                      <Icono aria-hidden="true" className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={1.75} />
                    </span>
                  );
                })()}
                <span className="min-w-0 text-sm font-semibold leading-snug text-ink sm:text-base">
                  {par.concepto}
                </span>
              </TarjetaEmparejar>
            )
          )}
        </ColumnaTarjetas>

        <ColumnaTarjetas titulo="Descripciones">
          {ronda.descripciones.map((par) =>
            resueltos.has(par.id) ? null : (
              <TarjetaEmparejar
                key={par.id}
                seleccionada={seleccion?.lado === 'descripcion' && seleccion.id === par.id}
                brillando={brillando === par.id}
                sacudir={fallo?.descripcion === par.id ? fallo.n : 0}
                onClick={() => elegir('descripcion', par.id)}
                reducirMovimiento={Boolean(reducirMovimiento)}
              >
                <span className="line-clamp-4 min-w-0 text-sm leading-relaxed text-ink">
                  {par.descripcion}
                </span>
              </TarjetaEmparejar>
            )
          )}
        </ColumnaTarjetas>
      </div>
    </div>
  );
}

function ColumnaTarjetas({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="eyebrow mb-2">{titulo}</p>
      <ul className="space-y-3">
        <AnimatePresence initial={false} mode="popLayout">
          {children}
        </AnimatePresence>
      </ul>
    </div>
  );
}

const resorte: Transition = { type: 'spring', stiffness: 380, damping: 30 };

function TarjetaEmparejar({
  seleccionada,
  brillando,
  sacudir,
  onClick,
  reducirMovimiento,
  children,
}: {
  seleccionada: boolean;
  brillando: boolean;
  /** Contador de fallos de esta tarjeta (0 = ninguno); cada cambio dispara una sacudida. */
  sacudir: number;
  onClick: () => void;
  reducirMovimiento: boolean;
  children: React.ReactNode;
}) {
  const [scope, animar] = useAnimate<HTMLButtonElement>();

  useEffect(() => {
    if (sacudir === 0 || reducirMovimiento || !scope.current) return;
    void animar(scope.current, { x: [0, -8, 8, -6, 6, 0] }, { duration: 0.4 });
  }, [sacudir, reducirMovimiento, animar, scope]);

  const estado = brillando
    ? 'border-success bg-success-soft'
    : seleccionada
      ? 'border-accent bg-accent-soft'
      : 'border-line bg-surface hover:border-line-strong hover:bg-surface-muted';

  return (
    <motion.li
      layout={!reducirMovimiento}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={
        reducirMovimiento
          ? { opacity: 0, transition: { duration: 0.15 } }
          : { opacity: 0, scale: 0.6, filter: 'blur(6px)', transition: { duration: 0.35, ease: 'easeIn' } }
      }
      transition={resorte}
    >
      <motion.button
        ref={scope}
        type="button"
        onClick={onClick}
        aria-pressed={seleccionada}
        animate={
          brillando
            ? { scale: reducirMovimiento ? 1 : [1, 1.04, 1.02] }
            : { scale: seleccionada ? 1.02 : 1 }
        }
        transition={{ duration: brillando ? 0.5 : 0.15 }}
        className={`flex min-h-[84px] w-full items-center gap-3 rounded-card border-[1.5px] p-3 text-left text-ink transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:p-4 ${estado}`}
      >
        {children}
        {brillando && (
          <CircleCheck aria-hidden="true" className="ml-auto h-6 w-6 shrink-0 text-success" />
        )}
      </motion.button>
    </motion.li>
  );
}

/* ------------------------------------------------------------------ */
/* Ordenar Conceptos                                                   */
/* ------------------------------------------------------------------ */

function JuegoOrdenar({ slug }: { slug: string }) {
  const secuencia = secuenciasPorSubarea[slug];
  const [elementos, setElementos] = useState<string[]>(() => (secuencia ? [...secuencia.elementos].reverse() : []));
  const [comprobado, setComprobado] = useState(false);
  const reducirMovimiento = useReducedMotion();
  const correcto = useMemo(
    () => Boolean(secuencia && elementos.every((elemento, indice) => elemento === secuencia.elementos[indice])),
    [elementos, secuencia]
  );

  if (!secuencia) {
    return (
      <div className="card flex flex-col items-center p-8 text-center" role="status">
        <ListOrdered aria-hidden="true" className="h-12 w-12 text-ink-subtle" strokeWidth={1.5} />
        <p className="mt-3 text-sm leading-6 text-ink-muted">Aún no hay una secuencia disponible para esta subárea.</p>
      </div>
    );
  }

  function mover(indice: number, direccion: -1 | 1) {
    const destino = indice + direccion;
    if (destino < 0 || destino >= elementos.length) return;
    setElementos((actuales) => {
      const nuevos = [...actuales];
      [nuevos[indice], nuevos[destino]] = [nuevos[destino], nuevos[indice]];
      return nuevos;
    });
    setComprobado(false);
  }

  function comprobar() {
    setComprobado(true);
    guardarIntento({ subareaSlug: slug, correcta: correcto, fecha: new Date().toISOString() });
  }

  return (
    <div>
      <div className="mb-4 flex items-center gap-4">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-card bg-warning-soft text-warning">
          <ListOrdered aria-hidden="true" className="h-8 w-8" strokeWidth={1.75} />
        </span>
        <div>
          <p className="eyebrow">Ordena los pasos</p>
          <h2 className="mt-1 text-xl font-semibold text-ink">{secuencia.titulo}</h2>
        </div>
      </div>
      <ol className="space-y-2">
        {elementos.map((elemento, indice) => {
          const enPosicion = elemento === secuencia.elementos[indice];
          const estado = comprobado
            ? enPosicion
              ? 'border-success bg-success-soft'
              : 'border-dashed border-danger bg-danger-soft'
            : 'border-line bg-surface';
          return (
            <motion.li
              key={elemento}
              layout={!reducirMovimiento}
              transition={resorte}
              className={`flex min-h-[72px] items-center gap-3 rounded-card border-[1.5px] p-3 transition-colors duration-200 sm:gap-4 sm:p-4 ${estado}`}
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-[1.5px] border-line-strong text-sm font-semibold tabular-nums text-ink-muted">
                {indice + 1}
              </span>
              <span className="min-w-0 flex-1 text-sm font-medium leading-5 text-ink">{elemento}</span>
              {comprobado &&
                (enPosicion ? (
                  <CircleCheck aria-label="Posición correcta" className="h-6 w-6 shrink-0 text-success" />
                ) : (
                  <CircleX aria-label="Posición incorrecta" className="h-6 w-6 shrink-0 text-danger" />
                ))}
              <span className="flex shrink-0 flex-col gap-1">
                <button
                  type="button"
                  onClick={() => mover(indice, -1)}
                  disabled={indice === 0}
                  aria-label={`Subir elemento ${indice + 1}`}
                  className="grid h-10 w-10 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink disabled:opacity-25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <ChevronUp aria-hidden="true" className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => mover(indice, 1)}
                  disabled={indice === elementos.length - 1}
                  aria-label={`Bajar elemento ${indice + 1}`}
                  className="grid h-10 w-10 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink disabled:opacity-25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <ChevronDown aria-hidden="true" className="h-5 w-5" />
                </button>
              </span>
            </motion.li>
          );
        })}
      </ol>
      <AnimatePresence>
        {comprobado && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={`mt-4 flex items-center gap-3 rounded-card border p-4 ${correcto ? 'border-success/40 bg-success-soft' : 'border-danger/40 bg-danger-soft'}`}
          >
            {!correcto && (
              <CircleX aria-hidden="true" className="h-7 w-7 shrink-0 text-danger" />
            )}
            {correcto && (
              <motion.span
                initial={reducirMovimiento ? false : { scale: 0.4, rotate: -15 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 320, damping: 12 }}
                className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-surface text-warning"
              >
                <Trophy aria-hidden="true" className="h-7 w-7" />
              </motion.span>
            )}
            <p className={`text-sm font-semibold ${correcto ? 'text-success' : 'text-danger'}`}>
              {correcto
                ? '¡Muy bien! La secuencia es correcta.'
                : 'Hay elementos fuera de lugar. Ajusta el orden y vuelve a comprobar.'}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
      <button
        type="button"
        onClick={comprobar}
        disabled={comprobado}
        className="btn btn-primary mt-4 min-h-14 w-full px-6 sm:w-auto"
      >
        Comprobar orden
      </button>
    </div>
  );
}
