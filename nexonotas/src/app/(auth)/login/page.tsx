import Link from 'next/link';
import { LoginForm } from '@/components/auth-forms';

export default function LoginPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Iniciar sesión</h1>
      <LoginForm />
      <p className="text-sm text-slate-600">
        ¿No tienes cuenta?{' '}
        <Link href="/signup" className="text-violet-700 underline">Regístrate</Link>
        {' · '}
        <Link href="/forgot-password" className="text-violet-700 underline">Recuperar contraseña</Link>
      </p>
    </div>
  );
}
