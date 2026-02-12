'use client';

import { usePathname } from 'next/navigation';

/**
 * Di halaman portal SIAKAD (/siakad/*) sidebar fixed lebar 16rem (w-64).
 * Wrapper ini memberi margin-left pada footer agar tidak menimpa sidebar saat scroll ke bawah.
 */
export function FooterPortalSpacer({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isPortalSiakad =
    pathname != null &&
    pathname.startsWith('/siakad') &&
    pathname !== '/siakad/login' &&
    pathname !== '/siakad/lupa-password';

  return (
    <div className={isPortalSiakad ? 'md:ml-64' : ''}>
      {children}
    </div>
  );
}
