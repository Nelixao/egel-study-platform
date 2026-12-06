'use client';

import { useActionState } from 'react';
import {
  actualizarPregunta,
  type PreguntaActionState,
} from '@/app/actions/preguntas';
import VinculoLeccionFields from './VinculoLeccionFields';

type Subarea = {
  id: number;
  nombre: string;
  areaNombre: string | null;
};

type Pregunta = {
  id: number;
  subareaId: number | null;
  leccionId: number | null;
  enunciado: string;
  opcionA: string;
  opcionB: string;
  opcionC: string;
  respuestaCorrecta: string;
  explicacion: string | null;
  pista: string | null;
  dificultad: string | null;
};

type Leccion = {
  id: number;
  subareaId: number | null;
  titulo: string;
};

const fieldClass =
  'w-full rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-accent/50';

export default function PreguntaForm({
  pregunta,
  subareas,
  lecciones,
}: {
  pregunta: Pregunta;
  subareas: Subarea[];
  lecciones: Leccion[];
}) {
  const [state, formAction, pending] = useActionState<
    PreguntaActionState,
    FormData
  >(actualizarPregunta, {});

  return (
    <form action={formAction} className="card divide-y divide-line overflow-hidden rounded-card">
      <input type="hidden" name="id" value={pregunta.id} />

      <VinculoLeccionFields
        subareas={subareas}
        lecciones={lecciones}
        subareaInicial={pregunta.subareaId}
        leccionInicial={pregunta.leccionId}
        dark
      />

      <div className="space-y-2 px-5 py-4">
        <label htmlFor="enunciado" className="block text-sm font-medium text-ink">
          Enunciado
        </label>
        <textarea
          id="enunciado"
          name="enunciado"
          required
          rows={4}
          defaultValue={pregunta.enunciado}
          className={fieldClass}
        />
      </div>

      <div className="space-y-3 px-5 py-4">
        <p className="text-sm font-medium text-ink">Opciones de respuesta</p>
        {[
          { name: 'opcionA', label: 'A', value: pregunta.opcionA },
          { name: 'opcionB', label: 'B', value: pregunta.opcionB },
          { name: 'opcionC', label: 'C', value: pregunta.opcionC },
        ].map((opcion) => (
          <div key={opcion.name} className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent-ink">
              {opcion.label}
            </span>
            <input
              type="text"
              name={opcion.name}
              required
              defaultValue={opcion.value}
              className={fieldClass}
            />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 px-5 py-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="respuestaCorrecta" className="block text-sm font-medium text-ink">
            Respuesta correcta
          </label>
          <select
            id="respuestaCorrecta"
            name="respuestaCorrecta"
            required
            defaultValue={pregunta.respuestaCorrecta}
            className={fieldClass}
          >
            <option value="A">A</option>
            <option value="B">B</option>
            <option value="C">C</option>
          </select>
        </div>
        <div className="space-y-2">
          <label htmlFor="dificultad" className="block text-sm font-medium text-ink">
            Dificultad
          </label>
          <select
            id="dificultad"
            name="dificultad"
            required
            defaultValue={pregunta.dificultad || 'media'}
            className={fieldClass}
          >
            <option value="facil">Fácil</option>
            <option value="media">Media</option>
            <option value="dificil">Difícil</option>
          </select>
        </div>
      </div>

      <div className="space-y-2 px-5 py-4">
        <label htmlFor="explicacion" className="block text-sm font-medium text-ink">
          Explicación
        </label>
        <textarea
          id="explicacion"
          name="explicacion"
          rows={4}
          defaultValue={pregunta.explicacion ?? ''}
          className={fieldClass}
        />
      </div>

      <div className="space-y-2 px-5 py-4">
        <label htmlFor="pista" className="block text-sm font-medium text-ink">
          Pista (opcional)
        </label>
        <p id="pista-ayuda" className="text-xs text-ink-muted">
          Ayuda al estudiante sin darle la respuesta directa.
        </p>
        <textarea
          id="pista"
          name="pista"
          rows={2}
          aria-describedby="pista-ayuda"
          defaultValue={pregunta.pista ?? ''}
          placeholder="Ej. Recuerda qué magnitud se conserva en un nodo."
          className={fieldClass}
        />
      </div>

      <div className="space-y-3 px-5 py-4">
        {state.error && (
          <p role="alert" className="rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger">
            {state.error}
          </p>
        )}
        {state.success && (
          <p role="status" className="rounded-xl border border-success/30 bg-success-soft px-4 py-3 text-sm text-success">
            Cambios guardados correctamente.
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-xl bg-accent py-3.5 font-semibold text-on-accent transition hover:brightness-110 disabled:cursor-wait disabled:opacity-60"
        >
          {pending ? 'Guardando...' : 'Guardar cambios'}
        </button>
      </div>
    </form>
  );
}
