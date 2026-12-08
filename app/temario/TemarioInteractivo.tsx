'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  obtenerIntentos,
  obtenerProgresoPorSubarea,
  type Intento,
  type PrecisionSubarea,
} from '@/lib/progreso';
import { estiloDeArea, type AreaEstilo } from '@/lib/area-estilo';
import { guardarPracticaPendiente } from '@/lib/practica-pendiente';
import {
  AREAS_TEMARIO,
  type AreaTemario,
  type SubareaTemario,
  type TemaTemario,
} from '@/lib/temario';
import PanelLeccion, { type SolicitudLeccion } from '@/components/leccion/PanelLeccion';

/** Por tema: ids de sus preguntas y cuántas vienen de cada subárea de la BD. */
export type PreguntasPorTema = Record<string, { ids: number[]; slugs: Record<string, number> }>;

type Orden = 'debil' | 'peso' | 'temario';

const OPCIONES_ORDEN: { valor: Orden; etiqueta: string }[] = [
  { valor: 'debil', etiqueta: 'Más débil primero' },
  { valor: 'peso', etiqueta: 'Por peso en el examen' },
  { valor: 'temario', etiqueta: 'Orden del temario' },
];

type Resumen = { total: number; correctas: number; precision: number | null };

const VACIO: Resumen = { total: 0, correctas: 0, precision: null };

function resumir(correctas: number, total: number): Resumen {
  return {
    total,
    correctas,
    precision: total > 0 ? Math.round((correctas / total) * 100) : null,
  };
}

function resumirSlugs(slugs: string[], progreso: PrecisionSubarea[]): Resumen {
  let total = 0;
  let correctas = 0;
  for (const resultado of progreso) {
    if (!slugs.includes(resultado.subareaSlug)) continue;
    total += resultado.total;
    correctas += resultado.correctas;
  }
  return resumir(correctas, total);
}

/** Menor precisión primero; lo que no tiene intentos va al final. */
function compararDebilidad(a: Resumen, b: Resumen): number {
  if (a.precision === null && b.precision === null) return 0;
  if (a.precision === null) return 1;
  if (b.precision === null) return -1;
  return a.precision - b.precision;
}

/** Rojo < 60 %, amarillo 60–79 %, verde ≥ 80 %. */
function colorPrecision(precision: number | null) {
  if (precision === null) return { barra: 'bg-surface-muted', texto: 'text-ink-subtle' };
  if (precision < 60) return { barra: 'bg-danger', texto: 'text-danger' };
  if (precision < 80) return { barra: 'bg-warning', texto: 'text-warning' };
  return { barra: 'bg-success', texto: 'text-success' };
}

type SubareaVista = {
  subarea: SubareaTemario;
  area: AreaTemario;
  estilo: AreaEstilo;
  resumen: Resumen;
  temas: { tema: TemaTemario; resumen: Resumen }[];
};

export default function TemarioInteractivo({
  preguntasPorTema,
}: {
  preguntasPorTema: PreguntasPorTema;
}) {
  const router = useRouter();
  const [progreso, setProgreso] = useState<PrecisionSubarea[]>([]);
  const [intentos, setIntentos] = useState<Intento[]>([]);
  const [orden, setOrden] = useState<Orden>('debil');
  const [panel, setPanel] = useState<SolicitudLeccion | null>(null);

  useEffect(() => {
    function actualizarProgreso() {
      setProgreso(obtenerProgresoPorSubarea());
      setIntentos(obtenerIntentos());
    }

    actualizarProgreso();
    window.addEventListener('egel-study-platform:progreso-actualizado', actualizarProgreso);
    return () => {
      window.removeEventListener('egel-study-platform:progreso-actualizado', actualizarProgreso);
    };
  }, []);

  // Aciertos e intentos por tema, a partir de la pregunta de cada intento.
  const resumenPorTema = useMemo(() => {
    const temaPorPregunta = new Map<number, string>();
    for (const [temaId, { ids }] of Object.entries(preguntasPorTema)) {
      for (const id of ids) temaPorPregunta.set(id, temaId);
    }
    const conteo = new Map<string, { total: number; correctas: number }>();
    for (const intento of intentos) {
      if (intento.preguntaId === undefined) continue;
      const temaId = temaPorPregunta.get(intento.preguntaId);
      if (!temaId) continue;
      const actual = conteo.get(temaId) ?? { total: 0, correctas: 0 };
      actual.total += 1;
      if (intento.correcta) actual.correctas += 1;
      conteo.set(temaId, actual);
    }
    return new Map(
      [...conteo].map(([temaId, { total, correctas }]) => [temaId, resumir(correctas, total)])
    );
  }, [intentos, preguntasPorTema]);

  const vistas: SubareaVista[] = useMemo(
    () =>
      AREAS_TEMARIO.flatMap((area) =>
        area.subareas.map((subarea) => {
          const temas = subarea.temas.map((tema) => ({
            tema,
            resumen: resumenPorTema.get(tema.id) ?? VACIO,
          }));
          if (orden !== 'temario') {
            temas.sort((a, b) => compararDebilidad(a.resumen, b.resumen));
          }
          return {
            subarea,
            area,
            estilo: estiloDeArea(area.estilo),
            resumen: resumirSlugs(subarea.slugs, progreso),
            temas,
          };
        })
      ),
    [orden, progreso, resumenPorTema]
  );

  const ordenadas = useMemo(() => {
    if (orden === 'temario') return vistas;
    const copia = [...vistas];
    if (orden === 'debil') {
      copia.sort((a, b) => compararDebilidad(a.resumen, b.resumen));
    } else {
      copia.sort(
        (a, b) =>
          b.subarea.reactivos - a.subarea.reactivos || compararDebilidad(a.resumen, b.resumen)
      );
    }
    return copia;
  }, [orden, vistas]);

  const progresoGlobal = resumirSlugs(
    AREAS_TEMARIO.flatMap((area) => area.subareas.flatMap((subarea) => subarea.slugs)),
    progreso
  );

  function abrirLeccion(subarea: SubareaTemario, tema: TemaTemario) {
    // La subárea de la BD con más preguntas del tema (las de lenguaje tienen varias).
    const slugs = Object.entries(preguntasPorTema[tema.id]?.slugs ?? {}).sort(
      (a, b) => b[1] - a[1]
    );
    setPanel({
      leccionId: null,
      subareaSlug: slugs[0]?.[0] ?? subarea.slugs[0],
      texto: `${tema.nombre}. ${tema.subtemas}`,
    });
  }

  function practicarTema(tema: TemaTemario) {
    const ids = preguntasPorTema[tema.id]?.ids ?? [];
    if (ids.length === 0) return;
    guardarPracticaPendiente([], true, ids);
    router.push('/simulador');
  }

  const renderLista = (lista: SubareaVista[]) => (
    <div className="space-y-4">
      {lista.map((vista) => (
        <SubareaCard
          key={vista.subarea.id}
          vista={vista}
          preguntasPorTema={preguntasPorTema}
          onAbrirTema={abrirLeccion}
          onPracticarTema={practicarTema}
        />
      ))}
    </div>
  );

  return (
    <div className="space-y-8">
      {/* Progreso global */}
      <section className="card rounded-card p-5 sm:p-7">
        <p className="text-[10px] font-semibold text-ink-muted uppercase tracking-[0.14em]">
          Precisión general
        </p>
        <p className="text-4xl font-bold text-ink tracking-tight mt-1.5 tabular-nums">
          {progresoGlobal.precision ?? 0}
          <span className="text-xl text-ink-subtle ml-0.5">%</span>
        </p>
        <p className="text-xs text-ink-muted mt-1.5">
          {progresoGlobal.correctas} de {progresoGlobal.total} respuestas correctas
        </p>
        <div className="mt-5 h-2.5 bg-surface-muted rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ease-out ${colorPrecision(progresoGlobal.precision).barra}`}
            style={{ width: `${progresoGlobal.precision ?? 0}%` }}
          />
        </div>
      </section>

      {/* Info del temario */}
      <section className="card rounded-card p-5 sm:p-6">
        <h2 className="font-semibold text-ink text-sm">Sobre este temario</h2>
        <p className="text-sm text-ink-muted mt-2 leading-relaxed">
          El Ceneval no publica la lista oficial de temas. Los temas salen del temario
          extendido armado a partir de la guía del sustentante, más algunos temas propios de la
          plataforma. Toca un tema para abrir su lección en la sección más relacionada, o
          practícalo solo con sus preguntas.
        </p>
      </section>

      {/* Orden */}
      <section className="space-y-2">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-xl font-bold text-ink tracking-tight">Subáreas y temas</h2>
          <label className="flex items-center gap-2 text-sm text-ink-muted">
            <span className="shrink-0">Ordenar:</span>
            <select
              value={orden}
              onChange={(evento) => setOrden(evento.target.value as Orden)}
              className="min-h-10 w-full rounded-card border border-line bg-surface px-3 py-2 text-sm font-medium text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent sm:w-auto"
            >
              {OPCIONES_ORDEN.map((opcion) => (
                <option key={opcion.valor} value={opcion.valor}>
                  {opcion.etiqueta}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="text-xs text-ink-subtle leading-relaxed">
          * Los porcentajes por tema son aproximados: cada pregunta se asigna a un solo tema, el
          que más coincide por palabras clave con su enunciado y explicación.
        </p>
      </section>

      {orden === 'temario' ? (
        <>
          <section>
            <SeccionTitulo
              titulo="Disciplinar específica de la profesión"
              detalle="140 reactivos · 3 áreas · 10 subáreas"
            />
            {renderLista(ordenadas.filter((vista) => vista.area.seccion === 'disciplinar'))}
          </section>
          <section>
            <SeccionTitulo
              titulo="Transversal de Lenguaje y Comunicación"
              detalle="60 reactivos · 2 áreas · común a todas las profesiones"
            />
            {renderLista(ordenadas.filter((vista) => vista.area.seccion === 'lenguaje'))}
          </section>
        </>
      ) : (
        renderLista(ordenadas)
      )}

      {panel && <PanelLeccion solicitud={panel} onClose={() => setPanel(null)} />}
    </div>
  );
}

function SeccionTitulo({ titulo, detalle }: { titulo: string; detalle: string }) {
  return (
    <div className="mb-4 px-1">
      <p className="text-[10px] font-semibold text-ink-muted uppercase tracking-[0.14em]">
        Sección
      </p>
      <h3 className="text-lg sm:text-xl font-bold text-ink tracking-tight mt-1">{titulo}</h3>
      <p className="text-sm text-ink-muted mt-1">{detalle}</p>
    </div>
  );
}

function BarraPrecision({ resumen, etiqueta }: { resumen: Resumen; etiqueta: string }) {
  return (
    <div
      className="h-2 overflow-hidden rounded-full bg-surface-muted"
      role="progressbar"
      aria-label={etiqueta}
      aria-valuenow={resumen.precision ?? 0}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-300 ease-out ${colorPrecision(resumen.precision).barra}`}
        style={{ width: `${resumen.precision ?? 0}%` }}
      />
    </div>
  );
}

function SubareaCard({
  vista,
  preguntasPorTema,
  onAbrirTema,
  onPracticarTema,
}: {
  vista: SubareaVista;
  preguntasPorTema: PreguntasPorTema;
  onAbrirTema: (subarea: SubareaTemario, tema: TemaTemario) => void;
  onPracticarTema: (tema: TemaTemario) => void;
}) {
  const [expandida, setExpandida] = useState(false);
  const { subarea, area, estilo, resumen, temas } = vista;
  const color = colorPrecision(resumen.precision);
  const idTemas = `temas-${subarea.id}`;

  return (
    <div className="card rounded-card overflow-hidden">
      <button
        type="button"
        className="w-full px-4 sm:px-6 pt-5 pb-4 text-left focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
        aria-expanded={expandida}
        aria-controls={idTemas}
        onClick={() => setExpandida((actual) => !actual)}
      >
        <span className="flex items-start justify-between gap-3">
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2 mb-1.5">
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${estilo.fondoSuave} ${estilo.texto}`}
              >
                {area.nombre}
              </span>
              <span className="text-[10px] font-semibold text-ink-muted uppercase tracking-[0.12em]">
                {subarea.reactivos} reactivos
              </span>
            </span>
            <span className="block font-semibold text-ink text-base leading-snug">
              {subarea.nombre}
            </span>
          </span>
          <span className="text-right shrink-0">
            {resumen.precision === null ? (
              <span className="block text-sm font-semibold text-ink-subtle">Sin practicar</span>
            ) : (
              <>
                <span className={`block text-2xl font-bold tracking-tight tabular-nums ${color.texto}`}>
                  {resumen.precision}%
                </span>
                <span className="block text-[11px] text-ink-subtle font-medium tabular-nums">
                  {resumen.correctas}/{resumen.total} aciertos
                </span>
              </>
            )}
          </span>
        </span>
        <span className="mt-3 block">
          <BarraPrecision resumen={resumen} etiqueta={`Precisión en ${subarea.nombre}`} />
        </span>
        <span className="mt-3 flex items-center justify-end gap-1.5 text-xs font-medium text-ink-muted">
          {expandida ? 'Ocultar temas' : `Ver ${temas.length} temas`}
          <svg
            aria-hidden="true"
            className={`h-4 w-4 transition-transform ${expandida ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m6 9 6 6 6-6" />
          </svg>
        </span>
      </button>

      {expandida && (
        <ul id={idTemas} className="border-t border-line divide-y divide-line">
          {temas.map(({ tema, resumen: resumenTema }) => {
            const colorTema = colorPrecision(resumenTema.precision);
            const totalPreguntas = preguntasPorTema[tema.id]?.ids.length ?? 0;
            return (
              <li key={tema.id} className="px-4 sm:px-6 py-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-5">
                  <button
                    type="button"
                    onClick={() => onAbrirTema(subarea, tema)}
                    className="group min-w-0 flex-1 rounded-card text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    aria-label={`Estudiar ${tema.nombre}: abrir la lección relacionada`}
                  >
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-ink group-hover:text-accent-ink group-hover:underline underline-offset-2">
                        {tema.nombre}
                      </span>
                      {tema.explicado && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-success-soft text-success">
                          Contenido disponible
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-ink-muted">
                      {tema.subtemas}
                    </span>
                  </button>

                  <div className="flex items-center justify-between gap-3 sm:w-44 sm:shrink-0 sm:flex-col sm:items-end">
                    <span className="text-sm tabular-nums sm:text-right">
                      {resumenTema.precision === null ? (
                        <span className="font-medium text-ink-subtle">Sin practicar</span>
                      ) : (
                        <>
                          <span className={`font-bold ${colorTema.texto}`}>
                            {resumenTema.precision}%
                          </span>
                          <span className="ml-1.5 text-xs text-ink-subtle">
                            {resumenTema.correctas}/{resumenTema.total}
                          </span>
                        </>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => onPracticarTema(tema)}
                      disabled={totalPreguntas === 0}
                      className="btn btn-secondary min-h-9 px-3 py-1.5 text-xs"
                      title={
                        totalPreguntas === 0
                          ? 'Este tema todavía no tiene preguntas asignadas'
                          : `${totalPreguntas} preguntas de este tema`
                      }
                    >
                      {totalPreguntas === 0 ? 'Sin preguntas' : 'Practicar este tema'}
                    </button>
                  </div>
                </div>
                <div className="mt-3">
                  <BarraPrecision resumen={resumenTema} etiqueta={`Precisión en ${tema.nombre}`} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
