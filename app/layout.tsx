import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { auth } from '@/auth';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ConditionalFooter from '@/components/ConditionalFooter';
import CookieBanner from '@/components/CookieBanner';
import 'katex/dist/katex.min.css';
import { SCRIPT_TEMA } from '@/lib/tema';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });

export const metadata: Metadata = {
  title: 'Simulador EGEL ICOMPU',
  description:
    'Plataforma de estudio abierta y sin fines de lucro para el EGEL Plus de Ingeniería Computacional. Simuladores, banco de preguntas y biblioteca de recursos.',
  keywords: [
    'EGEL',
    'ICOMPU',
    'Ingeniería Computacional',
    'Ceneval',
    'simulador',
    'examen de titulación',
  ],
  authors: [{ name: 'Proyecto EGEL ICOMPU' }],
  openGraph: {
    title: 'Simulador EGEL ICOMPU',
    description:
      'Estudia para el EGEL Plus ICOMPU con simuladores y banco de preguntas.',
    type: 'website',
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  return (
    // suppressHydrationWarning: SCRIPT_TEMA añade la clase .dark antes de hidratar.
    <html lang="es" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body className="flex min-h-screen flex-col overflow-x-hidden bg-canvas font-sans text-ink">
        <Navbar isAuthenticated={Boolean(session?.user)} />
        <div className="flex-1">{children}</div>
        <ConditionalFooter>
          <Footer />
        </ConditionalFooter>
        <CookieBanner />
      </body>
    </html>
  );
}