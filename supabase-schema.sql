create table if not exists public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id text not null,
  name text not null,
  phone text not null,
  address text not null,
  can_bring_tree boolean not null,
  created_at timestamptz not null default now()
);

create index if not exists event_registrations_event_id_idx
  on public.event_registrations (event_id);

-- Volunteer celebrations. Safe to run separately on existing registrations.
alter table public.event_registrations
  add column if not exists birth_date date,
  add column if not exists anniversary_date date,
  add column if not exists celebration jsonb;

revoke all on public.event_registrations from anon, authenticated;
grant select, insert, update on public.event_registrations to service_role;

alter table public.event_registrations enable row level security;

drop policy if exists "Service role can manage registrations"
  on public.event_registrations;

create policy "Service role can manage registrations"
  on public.event_registrations
  for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

create table if not exists public.events (
  id text primary key,
  title_english text not null,
  title_devanagari text not null,
  organizer text not null,
  organizer_english text not null,
  date date not null,
  date_label text not null,
  date_label_english text not null,
  location text not null,
  location_english text not null,
  theme text not null,
  theme_english text not null,
  summary text not null,
  summary_marathi text not null,
  status text not null check (status in ('open', 'upcoming', 'completed')),
  updated_at timestamptz not null default now()
);

create index if not exists events_status_idx
  on public.events (status);

alter table public.events enable row level security;

drop policy if exists "Service role can manage events"
  on public.events;

create policy "Service role can manage events"
  on public.events
  for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

create table if not exists public.gallery_images (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  caption text,
  created_at timestamptz not null default now()
);

alter table public.gallery_images
  add column if not exists media_type text,
  add column if not exists storage_path text,
  add column if not exists hidden boolean not null default false,
  add column if not exists bundled_id text unique;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'gallery-media', 'gallery-media', true, 4194304,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif',
        'video/mp4', 'video/webm', 'video/quicktime']
)
on conflict (id) do nothing;

alter table public.gallery_images enable row level security;

drop policy if exists "Service role can manage gallery"
  on public.gallery_images;

create policy "Service role can manage gallery"
  on public.gallery_images
  for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

-- Proof of Funds: only the server may read drafts or change the ledger.
create table if not exists public.fund_records (
  id uuid primary key,
  date date not null,
  category text not null check (category in ('in_kind', 'contribution', 'expense')),
  sponsor text not null check (length(trim(sponsor)) between 1 and 80),
  title text not null check (length(trim(title)) between 1 and 100),
  title_mr text not null default '',
  note text not null default '',
  note_mr text not null default '',
  amount_paise bigint check (amount_paise between 1 and 99999999999),
  proof_url text not null default '' check (proof_url = '' or proof_url ~* '^https://'),
  planned boolean not null default true,
  published boolean not null default false,
  check (category = 'in_kind' or amount_paise is not null)
);

alter table public.fund_records enable row level security;
revoke all on public.fund_records from anon, authenticated;
grant select, insert, update on public.fund_records to service_role;

-- Seed the two known commitments once. Re-running must not replace admin edits.
insert into public.fund_records
  (id, date, category, sponsor, title, title_mr, note, note_mr, planned, published)
values
  ('730fd02f-420b-43d1-ad9f-7ff0fa861285', '2026-11-24', 'in_kind',
   'BracketDex', 'Water tanker', 'पाण्याचा टँकर',
   'BracketDex arranged a water tanker for GreenPune.',
   'ब्रॅकेटडेक्सने ग्रीनपुणेसाठी पाण्याच्या टँकरची व्यवस्था केली.', false, true),
  ('89ea8482-c609-48b9-8e51-525832389e2f', '2027-01-05', 'in_kind',
   'BracketDex', 'Water tanker', 'पाण्याचा टँकर',
   'To mark the birthday of the founder of BracketDex.',
   'ब्रॅकेटडेक्सच्या संस्थापकांच्या वाढदिवसानिमित्त.', true, true)
on conflict (id) do nothing;

