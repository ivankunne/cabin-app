-- ════════════════════════════════════════════════════════════════════════
-- Foundation schema: organisations, properties, knowledge, guest signals.
--
-- Security model
--   • Every table has RLS enabled. Host access is granted through
--     organisation membership (public.is_org_member).
--   • The anon role has NO table privileges. Guests read a property's guide
--     only through public.get_guest_guide(), which returns published,
--     guest-visible data and nothing else.
--   • Guest writes (questions, feedback, events) happen server-side with the
--     service role after validation and rate limiting — never from the
--     browser directly.
-- ════════════════════════════════════════════════════════════════════════

-- ─── Enums ──────────────────────────────────────────────────────────────

create type public.member_role as enum ('owner', 'admin', 'member');

create type public.property_status as enum ('draft', 'published', 'archived');

-- Where a piece of knowledge belongs in the guide. `operations` is the
-- host-only area (cleaning, maintenance, suppliers) and is always private.
create type public.knowledge_category as enum (
  'arrival', 'home', 'rules', 'departure', 'local', 'safety', 'about', 'operations'
);

-- suggested  → produced by AI, awaiting host review. Never shown to guests.
-- draft      → saved by the host, not yet approved for the guide.
-- published  → approved, trusted knowledge.
create type public.knowledge_status as enum ('suggested', 'draft', 'published');

create type public.knowledge_visibility as enum ('guest', 'private');

create type public.knowledge_source as enum ('host', 'ai', 'import');

create type public.feedback_kind as enum ('stay_rating', 'missing_info', 'issue', 'comment');

create type public.question_outcome as enum ('answered', 'unknown', 'refused', 'error');

-- ─── Utilities ──────────────────────────────────────────────────────────

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ─── Profiles ───────────────────────────────────────────────────────────

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (char_length(full_name) <= 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- ─── Organisations ──────────────────────────────────────────────────────
-- A host account. Owns properties; has members. Billing attaches here later.

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger organizations_updated_at before update on public.organizations
  for each row execute function public.set_updated_at();

create table public.organization_members (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.member_role not null default 'member',
  created_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);

create index organization_members_user_idx on public.organization_members (user_id);

-- Membership checks. SECURITY DEFINER so policies on other tables can call
-- them without recursing into organization_members' own RLS.
create or replace function public.is_org_member(org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = org and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.has_org_role(org uuid, roles public.member_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = org
      and m.user_id = (select auth.uid())
      and m.role = any (roles)
  );
$$;

-- ─── Properties ─────────────────────────────────────────────────────────
-- Structured, fixed-shape facts live here (times, Wi-Fi, contact).
-- Everything explained in words lives in knowledge_items.

create table public.properties (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 80),
  name text not null check (char_length(name) between 1 and 120),
  area text check (char_length(area) <= 120),
  address text check (char_length(address) <= 300),
  tagline text check (char_length(tagline) <= 160),
  welcome_message text check (char_length(welcome_message) <= 2000),
  max_guests smallint check (max_guests between 1 and 99),
  bedrooms smallint check (bedrooms between 0 and 50),
  amenities text[] not null default '{}',
  check_in_time time,
  check_out_time time,
  wifi_network text check (char_length(wifi_network) <= 64),
  wifi_password text check (char_length(wifi_password) <= 128),
  host_name text check (char_length(host_name) <= 120),
  host_phone text check (char_length(host_phone) <= 40),
  host_email text check (char_length(host_email) <= 200),
  content_language text not null default 'nb' check (content_language in ('nb', 'en')),
  status public.property_status not null default 'draft',
  published_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index properties_org_idx on public.properties (organization_id);

create trigger properties_updated_at before update on public.properties
  for each row execute function public.set_updated_at();

-- A property never moves between organisations; child rows denormalise
-- organization_id for cheap RLS and rely on this invariant.
create or replace function public.prevent_org_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.organization_id <> old.organization_id then
    raise exception 'organization_id is immutable';
  end if;
  return new;
end;
$$;

create trigger properties_org_immutable before update of organization_id on public.properties
  for each row execute function public.prevent_org_change();

-- Child rows inherit organization_id from their property — callers cannot
-- spoof it.
create or replace function public.inherit_property_org()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  select p.organization_id into new.organization_id
  from public.properties p where p.id = new.property_id;
  if new.organization_id is null then
    raise exception 'property % not found', new.property_id;
  end if;
  return new;
end;
$$;

-- ─── Knowledge ──────────────────────────────────────────────────────────

create table public.knowledge_items (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  category public.knowledge_category not null,
  title text not null check (char_length(title) between 1 and 140),
  body text not null default '' check (char_length(body) <= 8000),
  -- Category-specific structured fields, validated in the app layer
  -- (e.g. local tips: { kind, url, address }).
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object'),
  status public.knowledge_status not null default 'draft',
  visibility public.knowledge_visibility not null default 'guest',
  source public.knowledge_source not null default 'host',
  -- For AI suggestions: the excerpt of the host's material it came from.
  source_excerpt text check (char_length(source_excerpt) <= 1000),
  is_featured boolean not null default false,
  position integer not null default 0,
  search tsvector generated always as (
    setweight(to_tsvector('simple', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(body, '')), 'B')
  ) stored,
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint operations_are_private check (category <> 'operations' or visibility = 'private'),
  constraint suggestions_not_featured check (status <> 'suggested' or not is_featured)
);

create index knowledge_items_property_idx
  on public.knowledge_items (property_id, category, position);
create index knowledge_items_search_idx on public.knowledge_items using gin (search);

create trigger knowledge_items_updated_at before update on public.knowledge_items
  for each row execute function public.set_updated_at();
create trigger knowledge_items_org before insert or update on public.knowledge_items
  for each row execute function public.inherit_property_org();

-- ─── Photos ─────────────────────────────────────────────────────────────

create table public.property_photos (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  storage_path text not null unique check (char_length(storage_path) <= 300),
  alt text check (char_length(alt) <= 300),
  width integer check (width > 0),
  height integer check (height > 0),
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create index property_photos_property_idx on public.property_photos (property_id, position);

create trigger property_photos_org before insert or update on public.property_photos
  for each row execute function public.inherit_property_org();

-- ─── Guest signals ──────────────────────────────────────────────────────
-- Written by the server (service role). `session_id` is a random per-browser
-- id; `client_hash` is a salted hash used only for rate limiting. No raw IPs
-- or guest identities are stored.

create table public.guest_questions (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  session_id text not null check (char_length(session_id) <= 64),
  question text not null check (char_length(question) between 1 and 1000),
  answer text check (char_length(answer) <= 4000),
  outcome public.question_outcome not null,
  source_item_ids uuid[] not null default '{}',
  locale text check (char_length(locale) <= 16),
  client_hash text check (char_length(client_hash) <= 128),
  model text check (char_length(model) <= 120),
  latency_ms integer,
  created_at timestamptz not null default now()
);

create index guest_questions_property_idx on public.guest_questions (property_id, created_at desc);
create index guest_questions_client_idx on public.guest_questions (client_hash, created_at desc);

create trigger guest_questions_org before insert or update on public.guest_questions
  for each row execute function public.inherit_property_org();

create table public.guest_feedback (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  session_id text check (char_length(session_id) <= 64),
  kind public.feedback_kind not null,
  rating smallint check (rating between 1 and 5),
  message text check (char_length(message) <= 2000),
  -- What the feedback refers to: a guide section, item title or question.
  context text check (char_length(context) <= 300),
  question_id uuid references public.guest_questions (id) on delete set null,
  client_hash text check (char_length(client_hash) <= 128),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  constraint rating_required check (kind <> 'stay_rating' or rating is not null),
  constraint has_content check (rating is not null or char_length(coalesce(message, '')) > 0 or context is not null)
);

create index guest_feedback_property_idx on public.guest_feedback (property_id, created_at desc);
create index guest_feedback_client_idx on public.guest_feedback (client_hash, created_at desc);

create trigger guest_feedback_org before insert or update on public.guest_feedback
  for each row execute function public.inherit_property_org();

create table public.guest_events (
  id bigint generated always as identity primary key,
  property_id uuid not null references public.properties (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  session_id text not null check (char_length(session_id) <= 64),
  type text not null check (type in ('view', 'open_section', 'copy_wifi', 'open_assistant', 'call_host')),
  target text check (char_length(target) <= 100),
  created_at timestamptz not null default now()
);

create index guest_events_property_idx on public.guest_events (property_id, created_at desc);

create trigger guest_events_org before insert or update on public.guest_events
  for each row execute function public.inherit_property_org();

-- ─── Row Level Security ─────────────────────────────────────────────────

alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.properties enable row level security;
alter table public.knowledge_items enable row level security;
alter table public.property_photos enable row level security;
alter table public.guest_questions enable row level security;
alter table public.guest_feedback enable row level security;
alter table public.guest_events enable row level security;

-- Defence in depth: guests never touch tables directly.
revoke all on
  public.profiles, public.organizations, public.organization_members,
  public.properties, public.knowledge_items, public.property_photos,
  public.guest_questions, public.guest_feedback, public.guest_events
from anon;

-- Profiles: your own only.
create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profiles: update own" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Organisations: members read; owners/admins rename.
create policy "organizations: members read" on public.organizations
  for select to authenticated using (public.is_org_member(id));
create policy "organizations: admins update" on public.organizations
  for update to authenticated
  using (public.has_org_role(id, array['owner', 'admin']::public.member_role[]))
  with check (public.has_org_role(id, array['owner', 'admin']::public.member_role[]));

-- Members: visible to fellow members. Invitations come later (server-side).
create policy "members: members read" on public.organization_members
  for select to authenticated using (public.is_org_member(organization_id));

-- Properties
create policy "properties: members read" on public.properties
  for select to authenticated using (public.is_org_member(organization_id));
create policy "properties: members create" on public.properties
  for insert to authenticated with check (public.is_org_member(organization_id));
create policy "properties: members update" on public.properties
  for update to authenticated
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));
create policy "properties: admins delete" on public.properties
  for delete to authenticated
  using (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]));

-- Knowledge & photos: full access for members of the owning organisation.
-- (INSERT checks run after the inherit trigger has set organization_id.)
create policy "knowledge: members all" on public.knowledge_items
  for all to authenticated
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));

create policy "photos: members all" on public.property_photos
  for all to authenticated
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));

-- Guest signals: members read; members may resolve/delete feedback.
create policy "questions: members read" on public.guest_questions
  for select to authenticated using (public.is_org_member(organization_id));
create policy "feedback: members read" on public.guest_feedback
  for select to authenticated using (public.is_org_member(organization_id));
create policy "feedback: members update" on public.guest_feedback
  for update to authenticated
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));
create policy "feedback: members delete" on public.guest_feedback
  for delete to authenticated using (public.is_org_member(organization_id));
create policy "events: members read" on public.guest_events
  for select to authenticated using (public.is_org_member(organization_id));

-- ─── New user bootstrap ─────────────────────────────────────────────────
-- Every new user gets a profile and their own organisation (as owner), so
-- the multi-tenant structure exists from the first sign-up.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_org_id uuid;
  display_name text := nullif(trim(new.raw_user_meta_data ->> 'full_name'), '');
begin
  insert into public.profiles (id, full_name) values (new.id, display_name);

  insert into public.organizations (name)
  values (coalesce(display_name, split_part(new.email, '@', 1), 'Mitt vertskap'))
  returning id into new_org_id;

  insert into public.organization_members (organization_id, user_id, role)
  values (new_org_id, new.id, 'owner');

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─── Public guest guide ─────────────────────────────────────────────────
-- The only read path for guests. Returns null for unknown or unpublished
-- slugs. With p_preview = true, org members can preview an unpublished guide.
-- Private and unapproved knowledge is never included.

create or replace function public.get_guest_guide(p_slug text, p_preview boolean default false)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'property', jsonb_build_object(
      'id', p.id,
      'slug', p.slug,
      'name', p.name,
      'area', p.area,
      'address', p.address,
      'tagline', p.tagline,
      'welcomeMessage', p.welcome_message,
      'maxGuests', p.max_guests,
      'bedrooms', p.bedrooms,
      'amenities', to_jsonb(p.amenities),
      'checkInTime', to_char(p.check_in_time, 'HH24:MI'),
      'checkOutTime', to_char(p.check_out_time, 'HH24:MI'),
      'wifiNetwork', p.wifi_network,
      'wifiPassword', p.wifi_password,
      'hostName', p.host_name,
      'hostPhone', p.host_phone,
      'hostEmail', p.host_email,
      'contentLanguage', p.content_language,
      'status', p.status,
      'updatedAt', p.updated_at
    ),
    'photos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', ph.id, 'path', ph.storage_path, 'alt', ph.alt,
        'width', ph.width, 'height', ph.height
      ) order by ph.position, ph.created_at)
      from public.property_photos ph
      where ph.property_id = p.id
    ), '[]'::jsonb),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', k.id, 'category', k.category, 'title', k.title, 'body', k.body,
        'details', k.details, 'featured', k.is_featured
      ) order by k.position, k.created_at)
      from public.knowledge_items k
      where k.property_id = p.id
        and k.status = 'published'
        and k.visibility = 'guest'
        and k.category <> 'operations'
    ), '[]'::jsonb)
  )
  from public.properties p
  where p.slug = p_slug
    and (
      p.status = 'published'
      or (p_preview and p.status = 'draft' and public.is_org_member(p.organization_id))
    );
$$;

revoke all on function public.get_guest_guide(text, boolean) from public;
grant execute on function public.get_guest_guide(text, boolean) to anon, authenticated, service_role;

-- Internal helpers are not part of the public API.
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.inherit_property_org() from public, anon, authenticated;

-- ─── Storage: property photos ───────────────────────────────────────────
-- Public bucket (photos are guest-facing). Objects live under
-- {organization_id}/{property_id}/{file}; writes require membership of the
-- organisation in the first path segment.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('property-photos', 'property-photos', true, 10485760,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create or replace function public.storage_object_org(object_name text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select case
    when split_part(object_name, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then split_part(object_name, '/', 1)::uuid
  end;
$$;

create policy "property photos: members read" on storage.objects
  for select to authenticated
  using (bucket_id = 'property-photos' and public.is_org_member(public.storage_object_org(name)));
create policy "property photos: members upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'property-photos' and public.is_org_member(public.storage_object_org(name)));
create policy "property photos: members update" on storage.objects
  for update to authenticated
  using (bucket_id = 'property-photos' and public.is_org_member(public.storage_object_org(name)));
create policy "property photos: members delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'property-photos' and public.is_org_member(public.storage_object_org(name)));
