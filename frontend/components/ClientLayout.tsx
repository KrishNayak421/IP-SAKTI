'use client';

import React from 'react';
import { usePathname } from 'next/navigation';

export function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLogin = pathname === '/login';

  if (isLogin) {
    return <div className="min-h-screen relative">{children}</div>;
  }

  return (
    <div className="min-h-screen relative w-full overflow-x-hidden">
      {children}
    </div>
  );
}
