'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOutAction } from '@/app/(auth)/actions';

export function AppNav({ firmName }: { firmName: string }) {
  const pathname = usePathname();
  const linkCls = (href: string) =>
    `px-3 py-2 rounded-lg text-sm font-medium ${
      pathname.startsWith(href) && href !== '/' ? 'bg-violet-100 text-violet-800'
      : pathname === href ? 'bg-violet-100 text-violet-800'
      : 'text-slate-600 hover:bg-slate-100'
    }`;

  return (
    <nav className="flex items-center gap-1" aria-label="Navegación principal">
      <Link href="/" className={linkCls('/')}>Clientes</Link>
      <Link href="/profile" className={linkCls('/profile')}>Perfil</Link>
      {firmName && <span className="hidden md:inline text-sm text-slate-500 px-2">{firmName}</span>}
      <form action={signOutAction}>
        <button type="submit" className="btn-secondary ml-1">Cerrar sesión</button>
      </form>
    </nav>
  );
}
