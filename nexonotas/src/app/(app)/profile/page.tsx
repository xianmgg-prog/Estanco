import { createClient } from '@/lib/supabase/server';
import { ProfileForm } from '@/components/profile-form';

export default async function ProfilePage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from('profiles').select('*').eq('id', user!.id).single();

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <h1 className="text-2xl font-semibold">Perfil</h1>
      <ProfileForm profile={profile ?? {}} />
    </div>
  );
}
