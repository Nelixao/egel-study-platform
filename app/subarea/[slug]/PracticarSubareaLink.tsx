'use client';

import Link from 'next/link';
import { guardarPracticaPendiente } from '@/lib/practica-pendiente';

export default function PracticarSubareaLink({
  subareaId,
}: {
  subareaId: number;
}) {
  return (
    <Link
      href="/simulador"
      onClick={() => guardarPracticaPendiente([subareaId], false)}
      className="btn btn-primary min-h-12 px-6"
    >
      Iniciar práctica
      <svg
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 5l7 7-7 7"
        />
      </svg>
    </Link>
  );
}
