'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCargando(true);

    const resultado = await signIn('credentials', {
      email,
      password,
      redirect: false,
    });

    setCargando(false);

    if (resultado?.error) {
      setError('Credenciales incorrectas');
    } else {
      router.push('/admin');
      router.refresh();
    }
  }

  return (
    <main className="min-h-screen bg-canvas flex items-center justify-center px-5">
      <div className="card rounded-card p-8 w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-card bg-accent flex items-center justify-center mx-auto mb-3">
            <span className="text-on-accent font-bold text-lg">E</span>
          </div>
          <h1 className="text-xl font-bold text-ink tracking-tight">
            Acceso administrador
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Solo para el administrador del sitio
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink mb-2">
              Correo
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-surface border border-line-strong rounded-xl px-4 py-3 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-accent/40"
              placeholder="admin@egel.local"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-ink mb-2">
              Contraseña
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-surface border border-line-strong rounded-xl px-4 py-3 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-accent/40"
              placeholder="********"
            />
          </div>

          {error && (
            <div className="bg-danger-soft border border-danger/30 text-danger text-sm rounded-xl p-3">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={cargando}
            className="w-full bg-accent hover:bg-accent-hover disabled:opacity-50 text-on-accent font-semibold py-3.5 rounded-xl tap-scale transition-all"
          >
            {cargando ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
      </div>
    </main>
  );
}