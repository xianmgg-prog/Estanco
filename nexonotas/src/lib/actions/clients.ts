'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { isValidEmail } from '@/lib/validations';

export type FormState = { error?: string; success?: string };

export async function createClientAction(prev: FormState, formData: FormData): Promise<FormState> {
  const name = String(formData.get('name') ?? '').trim();
  const internalCode = String(formData.get('internal_code') ?? '').trim().toUpperCase();
  const email = String(formData.get('email') ?? '').trim();

  if (!name) return { error: 'El nombre es obligatorio.' };
  if (!internalCode) return { error: 'El código interno es obligatorio.' };
  if (email && !isValidEmail(email)) return { error: 'El correo electrónico no es válido.' };

  const supabase = createClient();
  const { data, error } = await supabase
    .from('clients')
    .insert({ name, internal_code: internalCode, email: email || null })
    .select('id')
    .single();

  if (error) {
    if (error.code === '23505') return { error: 'Ya tienes un cliente con ese código interno.' };
    return { error: 'No se ha podido guardar el cliente. Inténtalo de nuevo.' };
  }
  revalidatePath('/');
  redirect(`/clients/${data.id}`);
}

export async function updateClientAction(
  clientId: string, prev: FormState, formData: FormData
): Promise<FormState> {
  const name = String(formData.get('name') ?? '').trim();
  const internalCode = String(formData.get('internal_code') ?? '').trim().toUpperCase();
  const email = String(formData.get('email') ?? '').trim();

  if (!name) return { error: 'El nombre es obligatorio.' };
  if (!internalCode) return { error: 'El código interno es obligatorio.' };
  if (email && !isValidEmail(email)) return { error: 'El correo electrónico no es válido.' };

  const supabase = createClient();
  const { error } = await supabase
    .from('clients')
    .update({ name, internal_code: internalCode, email: email || null })
    .eq('id', clientId);

  if (error) {
    if (error.code === '23505') return { error: 'Ya tienes un cliente con ese código interno.' };
    return { error: 'No se ha podido guardar el cliente. Inténtalo de nuevo.' };
  }
  revalidatePath('/');
  revalidatePath(`/clients/${clientId}`);
  redirect(`/clients/${clientId}`);
}
