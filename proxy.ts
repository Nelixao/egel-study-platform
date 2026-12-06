import { auth } from '@/auth';
import { NextResponse } from 'next/server';

// Solo el panel de administración requiere sesión. El modo estudio
// (inicio, lecciones, simulador, banco, juegos, repaso) es público.
export const proxy = auth((req) => {
  if (!req.auth) {
    return NextResponse.redirect(new URL('/login', req.nextUrl.origin));
  }
});

export const config = {
  matcher: ['/admin/:path*', '/admin'],
};
