import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { NoteForm } from '@/components/note-form';
import { ImageManager } from '@/components/image-manager';

export default async function EditNotePage({ params }: { params: { id: string } }) {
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
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <Link href={`/notes/${note.id}`} className="text-sm text-violet-700 underline">← Ver nota</Link>
        <h1 className="text-2xl font-semibold mt-1">Editar nota</h1>
        <p className="text-sm text-slate-600">Cliente: <strong>{client.name}</strong> ({client.internal_code})</p>
      </div>

      <NoteForm clientId={client.id} note={note} />

      <section className="border-t border-slate-200 pt-6">
        <h2 className="text-lg font-semibold mb-1">Fotografías</h2>
        <p className="text-sm text-slate-600 mb-4">
          Puedes guardar una fotografía sin transcripción: se conservará como imagen original.
        </p>
        <ImageManager noteId={note.id} images={signed} />
      </section>
    </div>
  );
}
