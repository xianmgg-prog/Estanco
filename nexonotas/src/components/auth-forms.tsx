'use client';

import { useFormState } from 'react-dom';
import { signInAction, signUpAction, requestResetAction, updatePasswordAction, type AuthState } from '@/app/(auth)/actions';
import { Alert } from '@/components/ui';

const initial: AuthState = {};

function Submit({ label, pendingLabel }: { label: string; pendingLabel: string }) {
  return (
    <button type="submit" className="btn-primary w-full"
      onClick={(e) => {
        const btn = e.currentTarget;
        requestAnimationFrame(() => { if (!btn.closest('form')?.querySelector('[aria-invalid="true"]')) btn.disabled = true; });
      }}
      onSubmitCapture={() => {}}>
      {label}
    </button>
  );
}

export function LoginForm() {
  const [state, formAction] = useFormState(signInAction, initial);
  return (
    <form action={formAction} className="space-y-4">
      {state.error && <Alert variant="error">{state.error}</Alert>}
      <div>
        <label htmlFor="email" className="label">Correo electrónico</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="input" />
      </div>
      <div>
        <label htmlFor="password" className="label">Contraseña</label>
        <input id="password" name="password" type="password" required autoComplete="current-password" className="input" />
      </div>
      <Submit label="Iniciar sesión" pendingLabel="Iniciando sesión…" />
    </form>
  );
}

export function SignupForm() {
  const [state, formAction] = useFormState(signUpAction, initial);
  return (
    <form action={formAction} className="space-y-4">
      {state.error && <Alert variant="error">{state.error}</Alert>}
      {state.success && <Alert variant="success">{state.success}</Alert>}
      <div>
        <label htmlFor="full_name" className="label">Tu nombre</label>
        <input id="full_name" name="full_name" type="text" autoComplete="name" className="input" />
      </div>
      <div>
        <label htmlFor="email" className="label">Correo electrónico</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="input" />
      </div>
      <div>
        <label htmlFor="password" className="label">Contraseña (mínimo 8 caracteres)</label>
        <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="input" />
      </div>
      <Submit label="Crear cuenta" pendingLabel="Creando cuenta…" />
    </form>
  );
}

export function ForgotForm() {
  const [state, formAction] = useFormState(requestResetAction, initial);
  return (
    <form action={formAction} className="space-y-4">
      {state.error && <Alert variant="error">{state.error}</Alert>}
      {state.success && <Alert variant="success">{state.success}</Alert>}
      <div>
        <label htmlFor="email" className="label">Correo electrónico</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="input" />
      </div>
      <Submit label="Enviar enlace" pendingLabel="Enviando…" />
    </form>
  );
}

export function ResetForm() {
  const [state, formAction] = useFormState(updatePasswordAction, initial);
  return (
    <form action={formAction} className="space-y-4">
      {state.error && <Alert variant="error">{state.error}</Alert>}
      <div>
        <label htmlFor="password" className="label">Nueva contraseña (mínimo 8 caracteres)</label>
        <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="input" />
      </div>
      <Submit label="Guardar contraseña" pendingLabel="Guardando…" />
    </form>
  );
}
