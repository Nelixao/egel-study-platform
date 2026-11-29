'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

export default function ConditionalFooter({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();

  return pathname.startsWith('/admin') ? children : null;
}
