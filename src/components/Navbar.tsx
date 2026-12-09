'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { cerrarSesion } from '@/app/actions/auth';
import ThemeToggle from '@/components/ThemeToggle';

const studyLinks = [
  { href: '/', label: 'Inicio' },
  { href: '/hoy', label: 'Hoy' },
  { href: '/simulador', label: 'Practicar' },
  { href: '/juegos', label: 'Juegos' },
  { href: '/temario', label: 'Temario' },
  { href: '/repaso-final', label: 'Repaso final' },
  { href: '/estadisticas', label: 'Estadísticas' },
];

const adminLinks = [
  { href: '/admin', label: 'Panel' },
  { href: '/admin/lecciones', label: 'Lecciones' },
  { href: '/admin/preguntas', label: 'Preguntas' },
  { href: '/admin/videos', label: 'Videos' },
  { href: '/admin/borradores', label: 'Borradores' },
];

export default function Navbar({
  isAuthenticated,
}: {
  isAuthenticated: boolean;
}) {
  const pathname = usePathname();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [desplazado, setDesplazado] = useState(false);
  const isAdmin = pathname.startsWith('/admin');
  const links = isAdmin ? adminLinks : studyLinks;

  useEffect(() => {
    function actualizarEstadoScroll() {
      setDesplazado(window.scrollY > 12);
    }

    actualizarEstadoScroll();
    window.addEventListener('scroll', actualizarEstadoScroll, { passive: true });
    return () => window.removeEventListener('scroll', actualizarEstadoScroll);
  }, []);

  return (
    <nav
      aria-label={isAdmin ? 'Navegación de administración' : 'Navegación de estudio'}
      className={`sticky top-0 z-50 border-b bg-surface/95 backdrop-blur-sm transition-colors duration-200 ${
        desplazado ? 'border-line' : 'border-transparent'
      }`}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex h-16 items-center justify-between gap-4">
          <Link
            href="/"
            onClick={() => setMenuAbierto(false)}
            className="flex items-center gap-2.5 rounded-card focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
          >
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-accent">
              <span className="text-sm font-bold text-on-accent">E</span>
            </div>
            <span className="font-semibold tracking-tight text-ink">
              {isAdmin ? 'Admin' : 'EGEL ICOMPU'}
            </span>
          </Link>

          <div className="hidden items-center gap-1 xl:flex">
            {links.map((link) => {
              const activo =
                pathname === link.href ||
                (link.href !== '/' &&
                  link.href !== '/admin' &&
                  pathname.startsWith(link.href));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={activo ? 'page' : undefined}
                  className={`flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                    activo
                      ? 'bg-accent-soft text-accent-ink'
                      : 'text-ink-muted hover:bg-surface-muted hover:text-ink'
                  }`}
                >
                  {link.href === '/estadisticas' && (
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        d="M4 19V5m0 14h17M8 15v-4m4 4V7m4 8v-6m4 6V4"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                  {link.label}
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-1">
            {isAdmin ? (
              <>
                <Link
                  href="/"
                  className="btn btn-ghost hidden text-sm xl:inline-flex"
                >
                  Volver a Estudiar
                </Link>
                <form action={cerrarSesion}>
                  <button
                    type="submit"
                    className="btn hidden text-sm text-danger hover:bg-danger-soft xl:inline-flex"
                  >
                    Salir
                  </button>
                </form>
              </>
            ) : (
              isAuthenticated && (
                <Link
                  href="/admin"
                  className="btn btn-ghost hidden text-sm xl:inline-flex"
                >
                  Modo Admin
                </Link>
              )
            )}

            <ThemeToggle />

            <button
              type="button"
              onClick={() => setMenuAbierto(!menuAbierto)}
              className="grid h-10 w-10 place-items-center rounded-card text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-accent xl:hidden"
              aria-label="Menú"
              aria-expanded={menuAbierto}
              aria-controls="menu-movil"
            >
              <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {menuAbierto ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {menuAbierto && (
          <div id="menu-movil" className="space-y-1 border-t border-line py-3 xl:hidden">
            {links.map((link) => {
              const activo =
                pathname === link.href ||
                (link.href !== '/' &&
                  link.href !== '/admin' &&
                  pathname.startsWith(link.href));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuAbierto(false)}
                  aria-current={activo ? 'page' : undefined}
                  className={`flex min-h-12 items-center gap-2 rounded-card px-4 text-base font-medium transition-colors ${
                    activo
                      ? 'bg-accent-soft text-accent-ink'
                      : 'text-ink-muted hover:bg-surface-muted hover:text-ink'
                  }`}
                >
                  {link.href === '/estadisticas' && (
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        d="M4 19V5m0 14h17M8 15v-4m4 4V7m4 8v-6m4 6V4"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                  {link.label}
                </Link>
              );
            })}
            {isAdmin ? (
              <>
                <Link
                  href="/"
                  onClick={() => setMenuAbierto(false)}
                  className="flex min-h-12 items-center gap-2 rounded-card px-4 text-base font-medium text-ink-muted hover:bg-surface-muted hover:text-ink"
                >
                  Volver a Estudiar
                </Link>
                <form action={cerrarSesion}>
                  <button
                    type="submit"
                    className="flex min-h-12 w-full items-center gap-2 rounded-card px-4 text-left text-base font-semibold text-danger hover:bg-danger-soft"
                  >
                    Salir
                  </button>
                </form>
              </>
            ) : (
              isAuthenticated && (
                <Link
                  href="/admin"
                  onClick={() => setMenuAbierto(false)}
                  className="flex min-h-12 items-center gap-2 rounded-card px-4 text-base font-semibold text-accent-ink hover:bg-accent-soft"
                >
                  Modo Admin
                </Link>
              )
            )}
          </div>
        )}
      </div>
    </nav>
  );
}