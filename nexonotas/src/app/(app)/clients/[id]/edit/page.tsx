import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { ClientForm } from '@/components/client-form';

export default async function EditClientPage({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const { data: client } = await supabase
    .from('clients').select('*').eq('id', params.id).single();
  if (!client) notFound();

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <Link href={`/clients/${client.id}`} className="text-sm text-violet-700 underline">← {client.name}</Link>
      <h1 className="text-2xl font-semibold">Editar cliente</h1>
      <ClientForm client={client} />
    </div>
  );
}
