import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Card, EmptyState } from '@/components/ui';

export default async function ClientPage({ params }: { params: { id: string } }) {
  const supabase = createClient();

  const { data: client } = await supabase
    .from('clients')
    .select('*')
    .eq('id', params.id)
    .single();
  if (!client) notFound();

  const { data: notes } = await supabase
    .from('notes')
    .select('id, title, note_date, accounting_period, reviewed_content, created_at, images(id)')
    .eq('client_id', client.id)
    .order('note_date', { ascending: false })
    .order('created_at', { ascending: false });

  const { data: mailings } = await supabase
    .from('mailings')
    .select('id, recipient, subject, status, requested_at')
    .eq('client_id', client.id)
    .order('requested_at', { ascending: false })
    .limit(20);

  const statusLabel: Record<string, string> = {
    prepared: 'Preparado', processing: 'Procesando', accepted: 'Aceptado por el proveedor',
    failed: 'Fallido', delivered: 'Entregado', bounced: 'Rebotado',
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/" className="text-sm text-violet-700 underline">← Clientes</Link>
          <h1 className="text-2xl font-semibold mt-1">{client.name}</h1>
          <p className="text-slate-600">
            Código {client.internal_code}
            {client.email && <> · {client.email}</>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/clients/${client.id}/mail`} className="btn-secondary">Preparar correo</Link>
          <Link href={`/clients/${client.id}/edit`} className="btn-secondary">Editar cliente</Link>
          <Link href={`/clients/${client.id}/notes/new`} className="btn-primary">Nueva nota</Link>
        </div>
      </div>

      <section>
        <h2 className="text-lg font-semibold mb-3">Historial de notas</h2>
        {!notes || notes.length === 0 ? (
          <EmptyState
            title="Este cliente todavía no tiene notas"
            actionHref={`/clients/${client.id}/notes/new`}
            actionLabel="Nueva nota"
          />
        ) : (
          <ul className="space-y-3">
            {notes.map((n) => (
              <li key={n.id}>
                <Link href={`/notes/${n.id}`} className="block">
                  <Card hover>
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <h3 className="font-semibold truncate">{n.title}</h3>
                        <p className="text-sm text-slate-600">
                          {n.note_date}
                          {n.accounting_period && <> · Periodo: {n.accounting_period}</>}
                          {(n.images?.length ?? 0) > 0 && <> · 📷 {n.images.length}</>}
                        </p>
                        {n.reviewed_content && (
                          <p className="text-sm text-slate-700 mt-2 line-clamp-2 whitespace-pre-wrap">
                            {n.reviewed_content}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 text-violet-700 mt-1">→</span>
                    </div>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-3">Historial de envíos</h2>
        {!mailings || mailings.length === 0 ? (
          <Card><p className="text-slate-600">Todavía no has enviado correos a este cliente.</p></Card>
        ) : (
          <ul className="space-y-2">
            {mailings.map((m) => (
              <li key={m.id}>
                <Card>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-medium">{m.subject}</span>
                    <span className="text-slate-600">{new Date(m.requested_at).toLocaleString('es-ES')}</span>
                  </div>
                  <p className="text-sm text-slate-600 mt-1">
                    Para: {m.recipient} · Estado: {statusLabel[m.status] ?? m.status}
                  </p>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
