'use client';

import { useId, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Lightbulb } from 'lucide-react';

/**
 * Botón "Necesito una pista" que despliega un recuadro con la pista.
 * No se renderiza si la pregunta no tiene pista.
 * Úsalo con `key={pregunta.id}` para que se oculte al cambiar de pregunta.
 */
export default function PistaBoton({ pista }: { pista?: string | null }) {
  const [visible, setVisible] = useState(false);
  const reducirMovimiento = useReducedMotion();
  const panelId = useId();
  const texto = pista?.trim();

  if (!texto) return null;

  return (
    <div className="mb-6">
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-expanded={visible}
        aria-controls={panelId}
        className="btn btn-secondary min-h-11"
      >
        <span aria-hidden="true">💡</span>
        {visible ? 'Ocultar pista' : 'Necesito una pista'}
      </button>

      <AnimatePresence initial={false}>
        {visible && (
          <motion.div
            id={panelId}
            role="note"
            initial={reducirMovimiento ? { opacity: 0 } : { opacity: 0, height: 0, y: -6 }}
            animate={reducirMovimiento ? { opacity: 1 } : { opacity: 1, height: 'auto', y: 0 }}
            exit={reducirMovimiento ? { opacity: 0 } : { opacity: 0, height: 0, y: -6 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <div className="mt-3 flex gap-3 rounded-card border border-warning/30 bg-warning-soft p-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface text-warning">
                <Lightbulb aria-hidden="true" className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="eyebrow text-warning">Pista</p>
                <p className="mt-1 text-sm leading-relaxed text-ink md:text-base">{texto}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
