import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { auth } from '@/auth';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ConditionalFooter from '@/components/ConditionalFooter';
import CookieBanner from '@/components/CookieBanner';
import 'katex/dist/katex.min.css';

const inter = Inter({ subsets: ['latin'] });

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
    <html lang="es">
      <body className={`${inter.className} bg-ios-canvas min-h-screen flex flex-col overflow-x-hidden`}>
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