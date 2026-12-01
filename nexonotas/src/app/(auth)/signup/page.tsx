import Link from 'next/link';
import { SignupForm } from '@/components/auth-forms';

export default function SignupPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Crear cuenta</h1>
      <SignupForm />
      <p className="text-sm text-slate-600">
        ¿Ya tienes cuenta?{' '}
        <Link href="/login" className="text-violet-700 underline">Inicia sesión</Link>
      </p>
    </div>
  );
}
