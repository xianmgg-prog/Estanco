'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { isValidEmail } from '@/lib/validations';

export type ProfileState = { error?: string; success?: string };

export async function updateProfileAction(prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const fullName = String(formData.get('full_name') ?? '').trim();
  const firmName = String(formData.get('firm_name') ?? '').trim();
  const replyTo = String(formData.get('reply_to_email') ?? '').trim();

  if (replyTo && !isValidEmail(replyTo)) return { error: 'El correo de respuesta no es válido.' };

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Sesión caducada. Vuelve a iniciar sesión; tus datos están en el formulario.' };

  const { error } = await supabase
    .from('profiles')
    .upsert({ id: user.id, full_name: fullName, firm_name: firmName, reply_to_email: replyTo || null });

  if (error) return { error: 'No se ha podido guardar el perfil. Inténtalo de nuevo.' };
  revalidatePath('/profile');
  return { success: 'Perfil guardado.' };
}
