import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { NoteForm } from '@/components/note-form';

export default async function NewNotePage({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const { data: client } = await supabase
    .from('clients').select('id, name, internal_code').eq('id', params.id).single();
  if (!client) notFound();

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <Link href={`/clients/${client.id}`} className="text-sm text-violet-700 underline">← {client.name}</Link>
        <h1 className="text-2xl font-semibold mt-1">Nueva nota</h1>
        <p className="text-sm text-slate-600">Cliente: <strong>{client.name}</strong> ({client.internal_code})</p>
      </div>
      <NoteForm clientId={client.id} />
      <p className="text-sm text-slate-600">
        Tras guardar podrás añadir una fotografía y transcribirla con IA.
      </p>
    </div>
  );
}
