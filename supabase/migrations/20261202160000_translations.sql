-- ════════════════════════════════════════════════════════════════════════
-- Translations of host content (English first; more locales later).
--
-- Each translation records `source_hash` = md5 of the source text it was
-- made from. The guest guide only serves a translation whose hash still
-- matches the current source, so guests never see an outdated translation —
-- they fall back to the original until it is re-translated.
-- ════════════════════════════════════════════════════════════════════════

create type public.translation_origin as enum ('machine', 'host');

-- Hash helpers shared by the app (same formula in src/lib/translation).
create or replace function public.knowledge_source_hash(title text, body text)
returns text
language sql
immutable
set search_path = ''
as $$ select md5(coalesce(title, '') || E'\n' || coalesce(body, '')) $$;

create or replace function public.property_source_hash(tagline text, welcome_message text)
returns text
language sql
immutable
set search_path = ''
as $$ select md5(coalesce(tagline, '') || E'\n' || coalesce(welcome_message, '')) $$;

create table public.knowledge_translations (
  item_id uuid not null references public.knowledge_items (id) on delete cascade,
  locale text not null check (locale in ('en')),
  property_id uuid not null references public.properties (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 300),
  body text not null default '' check (char_length(body) <= 16000),
  source_hash text not null,
  origin public.translation_origin not null default 'machine',
  updated_at timestamptz not null default now(),
  primary key (item_id, locale)
);

create table public.property_translations (
  property_id uuid not null references public.properties (id) on delete cascade,
  locale text not null check (locale in ('en')),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  tagline text check (char_length(tagline) <= 400),
  welcome_message text check (char_length(welcome_message) <= 4000),
  source_hash text not null,
  origin public.translation_origin not null default 'machine',
  updated_at timestamptz not null default now(),
  primary key (property_id, locale)
);

-- property_id / organization_id always come from the parent row.
create or replace function public.inherit_item_scope()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  select k.property_id, k.organization_id into new.property_id, new.organization_id
  from public.knowledge_items k where k.id = new.item_id;
  if new.property_id is null then
    raise exception 'knowledge item % not found', new.item_id;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger knowledge_translations_scope before insert or update on public.knowledge_translations
  for each row execute function public.inherit_item_scope();

create or replace function public.inherit_property_org_touch()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  select p.organization_id into new.organization_id from public.properties p where p.id = new.property_id;
  if new.organization_id is null then
    raise exception 'property % not found', new.property_id;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger property_translations_scope before insert or update on public.property_translations
  for each row execute function public.inherit_property_org_touch();

revoke all on function public.inherit_item_scope() from public, anon, authenticated;
revoke all on function public.inherit_property_org_touch() from public, anon, authenticated;

alter table public.knowledge_translations enable row level security;
alter table public.property_translations enable row level security;

revoke all on public.knowledge_translations, public.property_translations from anon;
grant select, insert, update, delete on public.knowledge_translations, public.property_translations to authenticated;
grant select, insert, update, delete on public.knowledge_translations, public.property_translations to service_role;

create policy "knowledge translations: members all" on public.knowledge_translations
  for all to authenticated
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));

create policy "property translations: members all" on public.property_translations
  for all to authenticated
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));

-- ─── Guest guide, now locale-aware ──────────────────────────────────────
-- p_locale: when set, includes a translation for each item / the welcome
-- text — only if it is current (hash matches the source).

drop function public.get_guest_guide(text, boolean);

create or replace function public.get_guest_guide(
  p_slug text,
  p_preview boolean default false,
  p_locale text default null
)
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
      'updatedAt', p.updated_at,
      'translation', (
        select jsonb_build_object('tagline', pt.tagline, 'welcomeMessage', pt.welcome_message)
        from public.property_translations pt
        where pt.property_id = p.id
          and pt.locale = p_locale
          and pt.source_hash = public.property_source_hash(p.tagline, p.welcome_message)
      )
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
        'details', k.details, 'featured', k.is_featured,
        'translation', (
          select jsonb_build_object('title', t.title, 'body', t.body)
          from public.knowledge_translations t
          where t.item_id = k.id
            and t.locale = p_locale
            and t.source_hash = public.knowledge_source_hash(k.title, k.body)
        )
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

revoke all on function public.get_guest_guide(text, boolean, text) from public;
grant execute on function public.get_guest_guide(text, boolean, text) to anon, authenticated, service_role;
grant execute on function public.knowledge_source_hash(text, text) to authenticated, service_role;
grant execute on function public.property_source_hash(text, text) to authenticated, service_role;
