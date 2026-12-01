import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { MailComposer } from '@/components/mail-composer';

export default async function MailPage({
  params, searchParams,
}: { params: { id: string }; searchParams: { note?: string } }) {
  const supabase = createClient();

  const { data: client } = await supabase
    .from('clients').select('*').eq('id', params.id).single();
  if (!client) notFound();

  const { data: notes } = await supabase
    .from('notes')
    .select('id, title, note_date, accounting_period, reviewed_content')
    .eq('client_id', client.id)
    .order('note_date', { ascending: false });

  const { data: profile } = await supabase
    .from('profiles').select('reply_to_email').eq('id', client.owner_id).single();

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <Link href={`/clients/${client.id}`} className="text-sm text-violet-700 underline">← {client.name}</Link>
        <h1 className="text-2xl font-semibold mt-1">Preparar correo</h1>
        <p className="text-sm text-slate-600">
          Cliente: <strong>{client.name}</strong> ({client.internal_code})
        </p>
      </div>
      <MailComposer
        clientId={client.id}
        clientName={client.name}
        clientEmail={client.email ?? ''}
        notes={(notes ?? []).map((n) => ({ ...n, note_date: String(n.note_date) }))}
        replyTo={profile?.reply_to_email ?? ''}
        preselectNoteId={searchParams.note ?? null}
      />
    </div>
  );
}
