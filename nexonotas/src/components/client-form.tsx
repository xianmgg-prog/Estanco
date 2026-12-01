'use client';

import { useFormState } from 'react-dom';
import { useState } from 'react';
import { createClientAction, updateClientAction, type FormState } from '@/lib/actions/clients';
import { normalizeCode } from '@/lib/validations';
import { Alert, Card } from '@/components/ui';

type Client = {
  id: string; name: string; internal_code: string; email: string | null;
};

const initial: FormState = {};

export function ClientForm({ client }: { client?: Client }) {
  const action = client
    ? updateClientAction.bind(null, client.id)
    : createClientAction;
  const [state, formAction] = useFormState(action, initial);
  const [name, setName] = useState(client?.name ?? '');

  return (
    <Card>
      <form action={formAction} className="space-y-4">
        {state.error && <Alert variant="error">{state.error}</Alert>}

        <div>
          <label htmlFor="name" className="label">Nombre o razón social *</label>
          <input
            id="name" name="name" type="text" required maxLength={200}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input"
          />
        </div>

        <div>
          <label htmlFor="internal_code" className="label">Código interno *</label>
          <input
            id="internal_code" name="internal_code" type="text" required maxLength={20}
            defaultValue={client?.internal_code ?? ''}
            placeholder={normalizeCode(name)}
            className="input font-mono uppercase"
          />
          <p className="text-xs text-slate-500 mt-1">
            Único dentro de tu cuenta. Si lo dejas con la propuesta, se usará «{normalizeCode(name)}».
          </p>
        </div>

        <div>
          <label htmlFor="email" className="label">Correo electrónico (opcional)</label>
          <input
            id="email" name="email" type="email"
            defaultValue={client?.email ?? ''}
            className="input"
          />
        </div>

        <div className="flex gap-2 pt-2">
          <button type="submit" className="btn-primary">
            {client ? 'Guardar cambios' : 'Crear cliente'}
          </button>
        </div>
      </form>
    </Card>
  );
}
