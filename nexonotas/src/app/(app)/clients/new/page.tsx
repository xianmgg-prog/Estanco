import { ClientForm } from '@/components/client-form';

export default function NewClientPage() {
  return (
    <div className="max-w-xl mx-auto space-y-6">
      <h1 className="text-2xl font-semibold">Nuevo cliente</h1>
      <ClientForm />
    </div>
  );
}
