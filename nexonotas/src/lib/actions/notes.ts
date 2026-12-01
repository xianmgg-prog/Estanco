'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

export type NoteState = { error?: string; success?: string };

export async function createNoteAction(
  clientId: string, prev: NoteState, formData: FormData
): Promise<NoteState> {
  const title = String(formData.get('title') ?? '').trim();
  const noteDate = String(formData.get('note_date') ?? '') || new Date().toISOString().slice(0, 10);
  const period = String(formData.get('accounting_period') ?? '').trim();
  const content = String(formData.get('reviewed_content') ?? '').trim();

  if (!title) return { error: 'El título es obligatorio.' };
  if (!content) return { error: 'Escribe el texto de la nota o añade una fotografía después de guardar.' };

  const supabase = createClient();
  const { data, error } = await supabase
    .from('notes')
    .insert({ client_id: clientId, title, note_date: noteDate, accounting_period: period || null, reviewed_content: content })
    .select('id')
    .single();

  if (error) return { error: 'No se ha podido guardar la nota. Tu contenido se conserva; vuelve a intentarlo.' };
  redirect(`/notes/${data.id}/edit`);
}

export async function updateNoteAction(
  noteId: string, clientId: string, prev: NoteState, formData: FormData
): Promise<NoteState> {
  const title = String(formData.get('title') ?? '').trim();
  const noteDate = String(formData.get('note_date') ?? '') || new Date().toISOString().slice(0, 10);
  const period = String(formData.get('accounting_period') ?? '').trim();
  const content = String(formData.get('reviewed_content') ?? '').trim();

  if (!title) return { error: 'El título es obligatorio.' };

  const supabase = createClient();
  const { error } = await supabase
    .from('notes')
    .update({ title, note_date: noteDate, accounting_period: period || null, reviewed_content: content })
    .eq('id', noteId);

  if (error) return { error: 'No se ha podido guardar la nota. Tu contenido se conserva; vuelve a intentarlo.' };
  revalidatePath(`/clients/${clientId}`);
  revalidatePath(`/notes/${noteId}`);
  return { success: 'Nota guardada.' };
}

export async function deleteNoteAction(noteId: string, clientId: string) {
  const supabase = createClient();
  await supabase.from('notes').delete().eq('id', noteId);
  revalidatePath(`/clients/${clientId}`);
  redirect(`/clients/${clientId}`);
}
