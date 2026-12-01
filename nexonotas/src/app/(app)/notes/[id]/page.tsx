import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Card } from '@/components/ui';
import { DeleteNoteButton } from '@/components/note-actions';
import { ImageGallery } from '@/components/image-gallery';

export default async function NotePage({ params }: { params: { id: string } }) {
  const supabase = createClient();

  const { data: note } = await supabase
    .from('notes')
    .select('*, clients(id, name, internal_code)')
    .eq('id', params.id)
    .single();
  if (!note) notFound();

  const client = Array.isArray(note.clients) ? note.clients[0] : note.clients;

  const { data: images } = await supabase
    .from('images').select('*').eq('note_id', note.id).order('created_at');

  const signed = await Promise.all(
    (images ?? []).map(async (img) => {
      const { data } = await supabase.storage
        .from('note-images')
        .createSignedUrl(img.storage_path, 3600);
      return { ...img, signedUrl: data?.signedUrl ?? null };
    })
  );

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <Link href={`/clients/${client.id}`} className="text-sm text-violet-700 underline">← {client.name}</Link>
        <div className="flex flex-wrap items-start justify-between gap-4 mt-1">
          <div>
            <h1 className="text-2xl font-semibold">{note.title}</h1>
            <p className="text-slate-600">
              {note.note_date}
              {note.accounting_period && <> · Periodo: {note.accounting_period}</>}
              {' · '}Cliente: <strong>{client.name}</strong> ({client.internal_code})
            </p>
          </div>
          <div className="flex gap-2">
            <Link href={`/clients/${client.id}/mail?note=${note.id}`} className="btn-secondary">Preparar correo</Link>
            <Link href={`/notes/${note.id}/edit`} className="btn-primary">Editar nota</Link>
          </div>
        </div>
      </div>

      <Card>
        {note.reviewed_content ? (
          <p className="whitespace-pre-wrap">{note.reviewed_content}</p>
        ) : (
          <p className="text-slate-500 italic">Esta nota no contiene texto todavía.</p>
        )}
      </Card>

      {signed.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-3">Fotografías</h2>
          <ImageGallery images={signed} readOnly />
        </section>
      )}

      <div className="flex justify-end">
        <DeleteNoteButton noteId={note.id} clientId={client.id} />
      </div>
    </div>
  );
}
