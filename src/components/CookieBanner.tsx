'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

export default function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem('cookie-consent');
    if (!consent) {
      // Pequeño delay para no aparecer instantáneamente
      const timer = setTimeout(() => setVisible(true), 800);
      return () => clearTimeout(timer);
    }
  }, []);

  function aceptar() {
    localStorage.setItem('cookie-consent', 'accepted');
    localStorage.setItem('cookie-consent-date', new Date().toISOString());
    setVisible(false);
  }

  function rechazar() {
    localStorage.setItem('cookie-consent', 'rejected');
    localStorage.setItem('cookie-consent-date', new Date().toISOString());
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div className="cookie-banner fixed bottom-4 left-4 right-4 z-[100] animate-slide-up md:left-auto md:right-6 md:max-w-md">
      <div className="card p-5">
        <div className="flex items-start gap-3 mb-3">
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-accent-soft">
            <span className="text-lg">🍪</span>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-ink">
              Usamos cookies
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              Utilizamos almacenamiento local para guardar tu progreso de
              estudio. No usamos cookies de rastreo publicitario.{' '}
              <Link
                href="/legal/cookies"
                className="font-medium text-accent-ink hover:underline"
              >
                Más información
              </Link>
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={rechazar}
            className="btn btn-secondary flex-1 text-sm"
          >
            Solo esenciales
          </button>
          <button
            onClick={aceptar}
            className="btn btn-primary flex-1 text-sm"
          >
            Aceptar
          </button>
        </div>
      </div>
    </div>
  );
}