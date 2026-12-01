'use client';

import { useFormState } from 'react-dom';
import { updateProfileAction, type ProfileState } from '@/lib/actions/profile';
import { Alert, Card } from '@/components/ui';

type Profile = {
  full_name?: string; firm_name?: string; reply_to_email?: string;
};

const initial: ProfileState = {};

export function ProfileForm({ profile }: { profile: Profile }) {
  const [state, formAction] = useFormState(updateProfileAction, initial);

  return (
    <Card>
      <form action={formAction} className="space-y-4">
        {state.error && <Alert variant="error">{state.error}</Alert>}
        {state.success && <Alert variant="success">{state.success}</Alert>}

        <div>
          <label htmlFor="full_name" className="label">Tu nombre</label>
          <input id="full_name" name="full_name" type="text" maxLength={120}
            defaultValue={profile.full_name ?? ''} className="input" />
        </div>
        <div>
          <label htmlFor="firm_name" className="label">Nombre de la asesoría</label>
          <input id="firm_name" name="firm_name" type="text" maxLength={120}
            defaultValue={profile.firm_name ?? ''} className="input" />
        </div>
        <div>
          <label htmlFor="reply_to_email" className="label">Correo de respuesta (recibirás las contestaciones de los clientes)</label>
          <input id="reply_to_email" name="reply_to_email" type="email"
            defaultValue={profile.reply_to_email ?? ''} className="input" />
          <p className="text-xs text-slate-500 mt-1">
            Si lo dejas vacío, las contestaciones irán al correo de tu cuenta.
          </p>
        </div>
        <button type="submit" className="btn-primary">Guardar perfil</button>
      </form>
    </Card>
  );
}
