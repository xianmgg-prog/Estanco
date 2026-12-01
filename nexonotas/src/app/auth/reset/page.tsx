import { ResetForm } from '@/components/auth-forms';

export default function ResetPage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-4">
        <h1 className="text-xl font-semibold">Nueva contraseña</h1>
        <ResetForm />
      </div>
    </main>
  );
}
