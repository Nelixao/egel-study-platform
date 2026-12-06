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
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-amber-300/30 bg-amber-300/10 px-4 text-sm font-semibold text-amber-100 transition-[background-color,border-color,transform] duration-150 hover:border-amber-300/50 hover:bg-amber-300/20 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300"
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
            <div className="mt-3 flex gap-3 rounded-2xl border border-amber-300/30 bg-gradient-to-br from-amber-300/[0.12] to-amber-500/[0.04] p-4 shadow-[0_0_24px_rgba(252,211,77,0.08)]">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-amber-300/20 text-amber-200">
                <Lightbulb aria-hidden="true" className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-amber-300">Pista</p>
                <p className="mt-1 text-sm leading-relaxed text-amber-50 md:text-base">{texto}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
