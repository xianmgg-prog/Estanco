import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { Card, EmptyState } from '@/components/ui';
import { ClientSearch } from '@/components/client-search';

export default async function ClientsPage({
  searchParams,
}: { searchParams: { q?: string } }) {
  const supabase = createClient();
  const q = (searchParams.q ?? '').trim();

  let query = supabase
    .from('clients')
    .select('id, name, internal_code, email, created_at')
    .order('created_at', { ascending: false });

  if (q) {
    const pattern = `%${q.replace(/[%_,()]/g, ' ')}%`;
    query = query.or(`name.ilike.${pattern},internal_code.ilike.${pattern}`);
  }

  const { data: clients } = await query;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Clientes</h1>
        <Link href="/clients/new" className="btn-primary">Crear cliente</Link>
      </div>

      <ClientSearch initialQuery={q} />

      {!clients || clients.length === 0 ? (
        q ? (
          <Card>
            <p className="text-slate-600">No hay clientes que coincidan con «{q}».</p>
          </Card>
        ) : (
          <EmptyState
            title="Crea tu primer cliente para empezar"
            description="Organiza los apuntes contables de cada cliente en un solo lugar."
            actionHref="/clients/new"
            actionLabel="Crear cliente"
          />
        )
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {clients.map((c) => (
            <li key={c.id}>
              <Link href={`/clients/${c.id}`} className="block">
                <Card hover>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-semibold text-lg">{c.name}</h2>
                    <span className="shrink-0 text-xs font-mono bg-violet-100 text-violet-800 rounded px-2 py-1">
                      {c.internal_code}
                    </span>
                  </div>
                  {c.email && <p className="text-sm text-slate-600 mt-1">{c.email}</p>}
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
