'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function ClientSearch({ initialQuery }: { initialQuery: string }) {
  const router = useRouter();
  const [q, setQ] = useState(initialQuery);

  return (
    <form role="search" onSubmit={(e) => {
      e.preventDefault();
      router.push(q.trim() ? `/?q=${encodeURIComponent(q.trim())}` : '/');
    }} className="flex gap-2">
      <label htmlFor="client-search" className="sr-only">Buscar clientes por nombre o código</label>
      <input
        id="client-search"
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Buscar por nombre o código"
        className="input max-w-sm"
      />
      <button type="submit" className="btn-secondary">Buscar</button>
    </form>
  );
}
