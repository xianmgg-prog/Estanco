'use client';

import { useFormState } from 'react-dom';
import { createNoteAction, updateNoteAction, type NoteState } from '@/lib/actions/notes';
import { Alert, Card } from '@/components/ui';

type Note = {
  id: string; client_id: string; title: string; note_date: string;
  accounting_period: string | null; reviewed_content: string | null;
};

const initial: NoteState = {};
const today = () => new Date().toISOString().slice(0, 10);

export function NoteForm({ clientId, note }: { clientId: string; note?: Note }) {
  const action = note
    ? updateNoteAction.bind(null, note.id, clientId)
    : createNoteAction.bind(null, clientId);
  const [state, formAction] = useFormState(action, initial);

  return (
    <Card>
      <form action={formAction} className="space-y-4">
        {state.error && <Alert variant="error">{state.error}</Alert>}
        {state.success && <Alert variant="success">{state.success}</Alert>}

        <div>
          <label htmlFor="title" className="label">Título *</label>
          <input id="title" name="title" type="text" required maxLength={200}
            defaultValue={note?.title ?? ''} className="input" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="note_date" className="label">Fecha de la nota</label>
            <input id="note_date" name="note_date" type="date"
              defaultValue={note?.note_date?.slice(0, 10) ?? today()} className="input" />
          </div>
          <div>
            <label htmlFor="accounting_period" className="label">Periodo contable (opcional)</label>
            <input id="accounting_period" name="accounting_period" type="text" maxLength={50}
              placeholder="Ej. 2025-T4"
              defaultValue={note?.accounting_period ?? ''} className="input" />
          </div>
        </div>

        <div>
          <label htmlFor="reviewed_content" className="label">Contenido de la nota</label>
          <textarea id="reviewed_content" name="reviewed_content" rows={8}
            defaultValue={note?.reviewed_content ?? ''} className="input" />
          <p className="text-xs text-slate-500 mt-1">
            Si transcribes una fotografía con IA, el texto propuesto aparecerá aquí para que lo revises antes de guardar.
          </p>
        </div>

        <div className="flex gap-2 pt-2">
          <button type="submit" className="btn-primary">
            {note ? 'Guardar nota' : 'Crear nota'}
          </button>
        </div>
        {!note && (
          <p className="text-sm text-slate-600">
            Tras crear la nota podrás añadir fotografías y transcribirlas con IA.
          </p>
        )}
      </form>
    </Card>
  );
}
