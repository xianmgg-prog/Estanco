import Link from 'next/link';
import { ForgotForm } from '@/components/auth-forms';

export default function ForgotPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Recuperar contraseña</h1>
      <p className="text-sm text-slate-600">
        Te enviaremos un correo con un enlace para restablecerla.
      </p>
      <ForgotForm />
      <p className="text-sm">
        <Link href="/login" className="text-violet-700 underline">Volver a iniciar sesión</Link>
      </p>
    </div>
  );
}
