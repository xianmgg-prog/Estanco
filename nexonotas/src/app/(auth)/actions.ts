'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

function getSiteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
}

export type AuthState = { error?: string; success?: string };

export async function signInAction(prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  if (!email || !password) return { error: 'Introduce correo y contraseña.' };

  const supabase = createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: 'No se ha podido iniciar sesión. Comprueba tus credenciales.' };

  redirect('/');
}

export async function signUpAction(prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  const fullName = String(formData.get('full_name') ?? '').trim();
  if (!email || !password) return { error: 'Introduce correo y contraseña.' };
  if (password.length < 8) return { error: 'La contraseña debe tener al menos 8 caracteres.' };

  const supabase = createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${getSiteUrl()}/auth/callback`, data: { full_name: fullName } },
  });
  if (error) return { error: 'No se ha podido crear la cuenta. Inténtalo de nuevo.' };
  return { success: 'Cuenta creada. Revisa tu correo para confirmar el registro si tu proveedor lo requiere.' };
}

export async function requestResetAction(prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get('email') ?? '').trim();
  if (!email) return { error: 'Introduce tu correo.' };

  const supabase = createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${getSiteUrl()}/auth/callback?next=/auth/reset`,
  });
  if (error) return { error: 'No se ha podido solicitar el restablecimiento.' };
  return { success: 'Si existe una cuenta con ese correo, recibirás un enlace para restablecer la contraseña.' };
}

export async function updatePasswordAction(prev: AuthState, formData: FormData): Promise<AuthState> {
  const password = String(formData.get('password') ?? '');
  if (password.length < 8) return { error: 'La contraseña debe tener al menos 8 caracteres.' };

  const supabase = createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: 'No se ha podido actualizar la contraseña.' };
  redirect('/');
}

export async function signOutAction() {
  const supabase = createClient();
  await supabase.auth.signOut();
  redirect('/login');
}
