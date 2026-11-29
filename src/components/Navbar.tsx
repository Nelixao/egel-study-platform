'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { cerrarSesion } from '@/app/actions/auth';

const studyLinks = [
  { href: '/', label: 'Inicio' },
  { href: '/hoy', label: 'Hoy' },
  { href: '/simulador', label: 'Practicar' },
  { href: '/juegos', label: 'Juegos' },
  { href: '/temario', label: 'Temario' },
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
      className={`glass-nav sticky top-3 z-50 mx-auto mt-3 w-[calc(100%_-_1rem)] max-w-6xl rounded-2xl border border-white/[0.08] shadow-[0_12px_36px_-24px_rgba(0,0,0,0.8)] transition-[background-color,box-shadow,border-color] duration-200 ${
        desplazado ? 'glass-nav-scrolled' : ''
      }`}
    >
      <div className="px-3 sm:px-5">
        <div className="flex items-center justify-between h-16">
          <Link
            href="/"
            onClick={() => setMenuAbierto(false)}
            className="flex items-center gap-2.5 group"
          >
            <div className="navbar-logo-mark w-9 h-9 rounded-[13px] bg-gradient-to-br from-[#1688FF] to-[#7068E8] flex items-center justify-center shadow-sm shadow-[#007AFF]/20 transition-all duration-300 group-hover:scale-105 group-hover:from-[#5856D6] group-hover:to-[#007AFF]">
              <span className="text-white font-bold text-sm">E</span>
            </div>
            <span className="font-semibold text-slate-100 tracking-tight group-hover:text-[#60A5FA] transition-colors">
              {isAdmin ? 'Admin' : 'EGEL ICOMPU'}
            </span>
          </Link>

          <div className="hidden xl:flex items-center gap-1 bg-slate-800/80 border border-slate-700/70 rounded-full p-1">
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
                  className={`nav-link min-h-[48px] flex items-center gap-1.5 px-3.5 py-1.5 text-sm rounded-full transition-[background-color,color,box-shadow] duration-200 font-medium ${
                    activo
                      ? 'nav-link-active text-blue-300 shadow-inner'
                      : 'text-slate-300 hover:bg-white/[0.04] hover:text-slate-100'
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

          <div className="flex items-center gap-2">
            {isAdmin ? (
              <>
                <Link
                  href="/"
                  className="hidden xl:inline-flex min-h-[48px] items-center gap-1.5 text-sm text-slate-300 hover:text-slate-100 px-3 py-2 rounded-full transition-colors"
                >
                  Volver a Estudiar
                </Link>
                <form action={cerrarSesion}>
                  <button
                    type="submit"
                    className="hidden xl:inline-flex min-h-[48px] items-center gap-1.5 bg-[#FF3B30]/10 hover:bg-[#FF3B30]/20 text-[#FF3B30] text-sm font-semibold px-4 py-2 rounded-full tap-scale transition-colors"
                  >
                    Salir
                  </button>
                </form>
              </>
            ) : (
              isAuthenticated && (
                <Link
                  href="/admin"
                  className="hidden xl:inline-flex min-h-[48px] items-center gap-1.5 text-sm text-slate-300 hover:text-slate-100 px-3 py-2 rounded-full transition-colors"
                >
                  Modo Admin
                </Link>
              )
            )}

            <button
              type="button"
              onClick={() => setMenuAbierto(!menuAbierto)}
              className="xl:hidden min-h-[48px] min-w-[48px] flex items-center justify-center rounded-full text-slate-200 hover:bg-slate-700/70 tap-scale"
              aria-label="Menú"
              aria-expanded={menuAbierto}
              aria-controls="menu-movil"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {menuAbierto ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {menuAbierto && (
          <div id="menu-movil" className="xl:hidden py-3 border-t border-slate-700/70 space-y-1 animate-slide-up">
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
                  className={`nav-mobile-link flex min-h-[48px] items-center gap-2 px-4 py-3 text-base rounded-xl transition-colors font-medium ${
                    activo
                      ? 'bg-blue-400/10 text-blue-300'
                      : 'text-slate-300 hover:bg-slate-800'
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
                  className="flex min-h-[48px] items-center gap-2 rounded-xl px-4 py-3 text-base font-medium text-slate-200 hover:bg-slate-800"
                >
                  Volver a Estudiar
                </Link>
                <form action={cerrarSesion}>
                  <button
                    type="submit"
                    className="flex min-h-[48px] w-full items-center gap-2 rounded-xl px-4 py-3 text-left text-base font-semibold text-rose-300 hover:bg-rose-400/10"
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
                  className="flex min-h-[48px] items-center gap-2 rounded-xl px-4 py-3 text-base font-semibold text-blue-300 hover:bg-blue-400/10"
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