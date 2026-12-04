-- ════════════════════════════════════════════════════════════════════════
-- Stays (booking links + calendar sync), cleaner links, notifications,
-- property types, stay-only knowledge, guest report photos.
-- ════════════════════════════════════════════════════════════════════════

-- ─── Properties ─────────────────────────────────────────────────────────
alter table public.properties
  add column property_type text check (property_type in ('cabin', 'sea_house', 'apartment', 'house', 'other')),
  add column cleaner_token text unique check (cleaner_token ~ '^[a-f0-9]{32}$'),
  add column cleaner_enabled boolean not null default false;

-- ─── Knowledge only for booked guests (e.g. door codes) ─────────────────
alter table public.knowledge_items
  add column stay_only boolean not null default false;
alter table public.knowledge_items
  add constraint stay_only_is_guest_content check (not stay_only or visibility = 'guest');

-- ─── Guest report photos ────────────────────────────────────────────────
alter table public.guest_feedback
  add column photo_path text check (char_length(photo_path) <= 300);

-- ─── Profiles: email alerts preference ──────────────────────────────────
alter table public.profiles
  add column email_alerts boolean not null default true;

-- ─── Calendar feeds (iCal export links from booking platforms) ─────────
create table public.calendar_feeds (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 60),
  url text not null check (url ~ '^https://' and char_length(url) <= 1000),
  last_synced_at timestamptz,
  last_error text check (char_length(last_error) <= 500),
  created_at timestamptz not null default now()
);
create index calendar_feeds_property_idx on public.calendar_feeds (property_id);
create trigger calendar_feeds_org before insert or update on public.calendar_feeds
  for each row execute function public.inherit_property_org();

-- ─── Stays (one per booking) ────────────────────────────────────────────
create table public.stays (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  token text not null unique default replace(gen_random_uuid()::text, '-', '')
    check (token ~ '^[a-f0-9]{32}$'),
  guest_name text check (char_length(guest_name) <= 120),
  check_in date not null,
  check_out date not null,
  source text not null default 'manual' check (source in ('manual', 'ical')),
  feed_id uuid references public.calendar_feeds (id) on delete cascade,
  external_uid text check (char_length(external_uid) <= 500),
  summary text check (char_length(summary) <= 200),
  notes text check (char_length(notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint stay_dates check (check_out >= check_in),
  constraint stay_feed_uid unique (feed_id, external_uid)
);
create index stays_property_dates_idx on public.stays (property_id, check_in);
create trigger stays_org before insert or update on public.stays
  for each row execute function public.inherit_property_org();
create trigger stays_updated_at before update on public.stays
  for each row execute function public.set_updated_at();

-- ─── Reports from cleaners / helpers ────────────────────────────────────
create table public.operation_reports (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  kind text not null check (kind in ('done', 'issue', 'restock', 'note')),
  message text check (char_length(message) <= 2000),
  photo_path text check (char_length(photo_path) <= 300),
  reporter_name text check (char_length(reporter_name) <= 120),
  client_hash text check (char_length(client_hash) <= 128),
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);
create index operation_reports_property_idx on public.operation_reports (property_id, created_at desc);
create index operation_reports_client_idx on public.operation_reports (client_hash, created_at desc);
create trigger operation_reports_org before insert or update on public.operation_reports
  for each row execute function public.inherit_property_org();

-- ─── Notifications (org-wide inbox) ─────────────────────────────────────
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  property_id uuid references public.properties (id) on delete cascade,
  type text not null check (type in (
    'guest_issue', 'guest_missing_info', 'guest_unanswered', 'guest_low_rating',
    'cleaner_done', 'cleaner_issue', 'cleaner_restock', 'cleaner_note',
    'calendar_new_stays', 'calendar_sync_failed'
  )),
  title text not null check (char_length(title) between 1 and 200),
  body text check (char_length(body) <= 1000),
  link text check (link ~ '^/' and char_length(link) <= 300),
  urgent boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_org_idx on public.notifications (organization_id, created_at desc);
create index notifications_unread_idx on public.notifications (organization_id) where read_at is null;

-- ─── RLS & grants ───────────────────────────────────────────────────────
alter table public.calendar_feeds enable row level security;
alter table public.stays enable row level security;
alter table public.operation_reports enable row level security;
alter table public.notifications enable row level security;

revoke all on public.calendar_feeds, public.stays, public.operation_reports, public.notifications from anon;
grant select, insert, update, delete on public.calendar_feeds, public.stays to authenticated;
grant select, update, delete on public.operation_reports to authenticated;
grant select, delete on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant select, insert, update, delete on public.calendar_feeds, public.stays, public.operation_reports, public.notifications
  to service_role;

create policy "feeds: members all" on public.calendar_feeds for all to authenticated
  using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
create policy "stays: members all" on public.stays for all to authenticated
  using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
create policy "reports: members read" on public.operation_reports for select to authenticated
  using (public.is_org_member(organization_id));
create policy "reports: members update" on public.operation_reports for update to authenticated
  using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
create policy "reports: members delete" on public.operation_reports for delete to authenticated
  using (public.is_org_member(organization_id));
create policy "notifications: members read" on public.notifications for select to authenticated
  using (public.is_org_member(organization_id));
create policy "notifications: members mark read" on public.notifications for update to authenticated
  using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
create policy "notifications: members delete" on public.notifications for delete to authenticated
  using (public.is_org_member(organization_id));

-- ─── Guide building, shared by the public guide and stay links ──────────
create or replace function public.build_guide(p_property_id uuid, p_locale text, p_include_stay_only boolean)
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
        'stayOnly', k.stay_only,
        'aliases', to_jsonb(k.question_aliases),
        'image', case when k.image_path is null then null else jsonb_build_object(
          'path', k.image_path, 'alt', k.image_alt, 'width', k.image_width, 'height', k.image_height
        ) end,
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
        and (p_include_stay_only or not k.stay_only)
    ), '[]'::jsonb)
  )
  from public.properties p
  where p.id = p_property_id;
$$;
revoke all on function public.build_guide(uuid, text, boolean) from public, anon, authenticated;

-- Public guide: never includes stay-only knowledge.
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
  select public.build_guide(p.id, p_locale, p_preview and public.is_org_member(p.organization_id))
  from public.properties p
  where p.slug = p_slug
    and (
      p.status = 'published'
      or (p_preview and p.status = 'draft' and public.is_org_member(p.organization_id))
    );
$$;

-- Stay link: the guide for one booking. Stay-only knowledge (door codes …)
-- is included from the day before arrival until the day after departure,
-- in Norwegian time.
create or replace function public.get_stay_guide(p_token text, p_locale text default null)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with s as (
    select st.*, (now() at time zone 'Europe/Oslo')::date as today
    from public.stays st
    where st.token = p_token
  )
  select public.build_guide(p.id, p_locale, s.today between s.check_in - 1 and s.check_out + 1)
    || jsonb_build_object('stay', jsonb_build_object(
      'guestName', s.guest_name,
      'checkIn', s.check_in,
      'checkOut', s.check_out,
      'active', s.today between s.check_in - 1 and s.check_out + 1,
      'upcoming', s.today < s.check_in - 1
    ))
  from s
  join public.properties p on p.id = s.property_id
  where p.status = 'published' and p_token ~ '^[a-f0-9]{32}$';
$$;

-- Cleaner link: cleaning notes and upcoming changeovers — dates only, no
-- guest names, no guest-facing secrets.
create or replace function public.get_cleaner_view(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'property', jsonb_build_object('id', p.id, 'name', p.name, 'area', p.area, 'address', p.address),
    'notes', coalesce((
      select jsonb_agg(jsonb_build_object('id', k.id, 'title', k.title, 'body', k.body) order by k.position, k.created_at)
      from public.knowledge_items k
      where k.property_id = p.id and k.category = 'operations' and k.status = 'published'
    ), '[]'::jsonb),
    'changeovers', coalesce((
      select jsonb_agg(jsonb_build_object(
        'checkOut', st.check_out,
        'nextCheckIn', (
          select min(n.check_in) from public.stays n
          where n.property_id = p.id and n.check_in >= st.check_out and n.id <> st.id
        )
      ) order by st.check_out)
      from (
        select * from public.stays
        where property_id = p.id and check_out >= (now() at time zone 'Europe/Oslo')::date - 1
        order by check_out
        limit 12
      ) st
    ), '[]'::jsonb)
  )
  from public.properties p
  where p.cleaner_enabled and p.cleaner_token = p_token and p_token ~ '^[a-f0-9]{32}$';
$$;

revoke all on function public.get_stay_guide(text, text) from public;
revoke all on function public.get_cleaner_view(text) from public;
grant execute on function public.get_stay_guide(text, text) to anon, authenticated, service_role;
grant execute on function public.get_cleaner_view(text) to anon, authenticated, service_role;
