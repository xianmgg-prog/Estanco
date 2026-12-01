-- NexoNotas: esquema inicial + RLS
-- Ejecutar en Supabase -> SQL Editor

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text,
  firm_name text,
  reply_to_email text,
  created_at timestamptz not null default now()
);

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade default auth.uid(),
  name text not null,
  internal_code text not null,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, internal_code)
);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients on delete cascade,
  title text not null,
  note_date date not null default current_date,
  accounting_period text,
  reviewed_content text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.images (
  id uuid primary key default gen_random_uuid(),
  note_id uuid not null references public.notes on delete cascade,
  storage_path text not null,
  mime_type text,
  size_bytes bigint,
  created_at timestamptz not null default now()
);

create table if not exists public.transcriptions (
  id uuid primary key default gen_random_uuid(),
  image_id uuid not null references public.images on delete cascade,
  original_text text,
  status text not null default 'pending' check (status in ('pending','processing','completed','failed')),
  generated_at timestamptz,
  reviewed_at timestamptz
);

create table if not exists public.mailings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade default auth.uid(),
  client_id uuid not null references public.clients on delete cascade,
  recipient text not null,
  subject text not null,
  sent_content text not null,
  status text not null default 'prepared' check (status in ('prepared','processing','accepted','failed','delivered','bounced')),
  provider_id text,
  status_message text,
  requested_at timestamptz not null default now(),
  events jsonb not null default '[]'::jsonb
);

create table if not exists public.mailing_items (
  mailing_id uuid not null references public.mailings on delete cascade,
  note_id uuid not null references public.notes on delete cascade,
  image_id uuid references public.images on delete set null,
  primary key (mailing_id, note_id, image_id)
);

create index if not exists idx_clients_owner on public.clients (owner_id);
create index if not exists idx_notes_client on public.notes (client_id, note_date desc);
create index if not exists idx_images_note on public.images (note_id);
create index if not exists idx_transcriptions_image on public.transcriptions (image_id);
create index if not exists idx_mailings_client on public.mailings (client_id, requested_at desc);

-- updated_at automático
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger trg_clients_updated before update on public.clients for each row execute function public.set_updated_at();
create trigger trg_notes_updated before update on public.notes for each row execute function public.set_updated_at();

-- Perfil al registrarse
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name) values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''));
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- RLS
alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.notes enable row level security;
alter table public.images enable row level security;
alter table public.transcriptions enable row level security;
alter table public.mailings enable row level security;
alter table public.mailing_items enable row level security;

create policy "own profile" on public.profiles
  for all using (id = auth.uid()) with check (id = auth.uid());

create policy "own clients" on public.clients
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "own notes" on public.notes for all using (
  client_id in (select id from public.clients where owner_id = auth.uid())
) with check (
  client_id in (select id from public.clients where owner_id = auth.uid())
);

create policy "own images" on public.images for all using (
  note_id in (select n.id from public.notes n join public.clients c on c.id = n.client_id
              where c.owner_id = auth.uid())
) with check (
  note_id in (select n.id from public.notes n join public.clients c on c.id = n.client_id
              where c.owner_id = auth.uid())
);

create policy "own transcriptions" on public.transcriptions for all using (
  image_id in (
    select i.id from public.images i
    join public.notes n on n.id = i.note_id
    join public.clients c on c.id = n.client_id
    where c.owner_id = auth.uid())
) with check (
  image_id in (
    select i.id from public.images i
    join public.notes n on n.id = i.note_id
    join public.clients c on c.id = n.client_id
    where c.owner_id = auth.uid())
);

create policy "own mailings" on public.mailings
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "own mailing items" on public.mailing_items for all using (
  mailing_id in (select id from public.mailings where owner_id = auth.uid())
) with check (
  mailing_id in (select id from public.mailings where owner_id = auth.uid())
);

-- Bucket privado de imágenes + políticas por carpeta de usuario
insert into storage.buckets (id, name, public) values ('note-images', 'note-images', false)
on conflict (id) do nothing;

create policy "own folder read" on storage.objects for select to authenticated
  using (bucket_id = 'note-images' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "own folder insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'note-images' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "own folder update" on storage.objects for update to authenticated
  using (bucket_id = 'note-images' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'note-images' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "own folder delete" on storage.objects for delete to authenticated
  using (bucket_id = 'note-images' and (storage.foldername(name))[1] = auth.uid()::text);
