-- ════════════════════════════════════════════════════════════════════════
-- Review links, guest arrival times, messages sent, location (weather),
-- extras guests can request, team invites and push subscriptions.
-- ════════════════════════════════════════════════════════════════════════

-- ─── Properties: location and review links ──────────────────────────────
alter table public.properties
  add column latitude double precision check (latitude between -90 and 90),
  add column longitude double precision check (longitude between -180 and 180),
  add column review_url_google text check (review_url_google ~ '^https://' and char_length(review_url_google) <= 500),
  add column review_url_airbnb text check (review_url_airbnb ~ '^https://' and char_length(review_url_airbnb) <= 500),
  add column review_url_booking text check (review_url_booking ~ '^https://' and char_length(review_url_booking) <= 500);

-- ─── Stays: arrival time from the guest, messages the host has sent ─────
alter table public.stays
  add column arrival_eta text check (arrival_eta ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  add column guest_count smallint check (guest_count between 1 and 50),
  add column arrival_submitted_at timestamptz,
  add column messages_sent jsonb not null default '{}'::jsonb;

-- ─── Extras guests can request (late checkout, firewood, linen …) ───────
create table public.extras (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '' check (char_length(description) <= 1000),
  price_text text check (char_length(price_text) <= 60),
  active boolean not null default true,
  position integer not null default 0,
  -- Machine translations, current only while source_hash matches the text.
  translations jsonb not null default '{}'::jsonb,
  source_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index extras_property_idx on public.extras (property_id, position);
create trigger extras_org before insert or update on public.extras
  for each row execute function public.inherit_property_org();
create trigger extras_updated_at before update on public.extras
  for each row execute function public.set_updated_at();

create table public.extra_requests (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  extra_id uuid references public.extras (id) on delete set null,
  extra_title text not null check (char_length(extra_title) between 1 and 120),
  stay_id uuid references public.stays (id) on delete cascade,
  guest_name text check (char_length(guest_name) <= 120),
  contact text check (char_length(contact) <= 200),
  message text check (char_length(message) <= 1000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  client_hash text check (char_length(client_hash) <= 128),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create index extra_requests_property_idx on public.extra_requests (property_id, created_at desc);
create index extra_requests_stay_idx on public.extra_requests (stay_id);
create index extra_requests_client_idx on public.extra_requests (client_hash, created_at desc);
create trigger extra_requests_org before insert or update on public.extra_requests
  for each row execute function public.inherit_property_org();

-- ─── Team invites ───────────────────────────────────────────────────────
create table public.organization_invites (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  email text not null check (email = lower(email) and char_length(email) between 3 and 320),
  role public.member_role not null default 'member' check (role <> 'owner'),
  token text not null unique default replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')
    check (token ~ '^[a-f0-9]{64}$'),
  invited_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  accepted_at timestamptz,
  unique (organization_id, email)
);

-- Which organisation a member is working in, when they belong to several.
alter table public.profiles
  add column active_organization_id uuid references public.organizations (id) on delete set null;

-- ─── Push subscriptions (per device) ────────────────────────────────────
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  user_agent text check (char_length(user_agent) <= 300),
  created_at timestamptz not null default now()
);
create index push_subscriptions_user_idx on public.push_subscriptions (user_id);

-- ─── Notification types ─────────────────────────────────────────────────
alter table public.notifications drop constraint notifications_type_check;
alter table public.notifications add constraint notifications_type_check check (type in (
  'guest_issue', 'guest_missing_info', 'guest_unanswered', 'guest_low_rating',
  'cleaner_done', 'cleaner_issue', 'cleaner_restock', 'cleaner_note',
  'calendar_new_stays', 'calendar_sync_failed',
  'guest_arrival', 'extra_request'
));

-- ─── RLS & grants ───────────────────────────────────────────────────────
alter table public.extras enable row level security;
alter table public.extra_requests enable row level security;
alter table public.organization_invites enable row level security;
alter table public.push_subscriptions enable row level security;

revoke all on public.extras, public.extra_requests, public.organization_invites, public.push_subscriptions from anon;
grant select, insert, update, delete on public.extras to authenticated;
grant select, update, delete on public.extra_requests to authenticated;
grant select, insert, delete on public.organization_invites to authenticated;
grant select, insert, delete on public.push_subscriptions to authenticated;
grant select, insert, update, delete
  on public.extras, public.extra_requests, public.organization_invites, public.push_subscriptions
  to service_role;

create policy "extras: members all" on public.extras for all to authenticated
  using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
create policy "extra requests: members read" on public.extra_requests for select to authenticated
  using (public.is_org_member(organization_id));
create policy "extra requests: members update" on public.extra_requests for update to authenticated
  using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
create policy "extra requests: members delete" on public.extra_requests for delete to authenticated
  using (public.is_org_member(organization_id));
create policy "invites: admins manage" on public.organization_invites for all to authenticated
  using (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]))
  with check (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]));
create policy "push: own devices" on public.push_subscriptions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ─── Guide: location, review links and extras ───────────────────────────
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
      'propertyType', p.property_type,
      'latitude', p.latitude,
      'longitude', p.longitude,
      'reviewLinks', jsonb_strip_nulls(jsonb_build_object(
        'google', p.review_url_google,
        'airbnb', p.review_url_airbnb,
        'booking', p.review_url_booking
      )),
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
    ), '[]'::jsonb),
    'extras', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', e.id, 'title', e.title, 'description', e.description, 'price', e.price_text,
        'translation', case
          when e.source_hash = public.knowledge_source_hash(e.title, e.description) then e.translations -> p_locale
        end
      ) order by e.position, e.created_at)
      from public.extras e
      where e.property_id = p.id and e.active
    ), '[]'::jsonb)
  )
  from public.properties p
  where p.id = p_property_id;
$$;
revoke all on function public.build_guide(uuid, text, boolean) from public, anon, authenticated;

-- Stay link: also the guest's own arrival details and extra requests.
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
    where st.token = p_token and st.ignored_at is null
  )
  select public.build_guide(p.id, p_locale, s.today between s.check_in - 1 and s.check_out + 1)
    || jsonb_build_object('stay', jsonb_build_object(
      'guestName', s.guest_name,
      'checkIn', s.check_in,
      'checkOut', s.check_out,
      'active', s.today between s.check_in - 1 and s.check_out + 1,
      'upcoming', s.today < s.check_in - 1,
      'arrivalTime', s.arrival_eta,
      'guestCount', s.guest_count,
      'feedUrl', (select f.url from public.calendar_feeds f where f.id = s.feed_id),
      'requests', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', r.id, 'extraId', r.extra_id, 'title', r.extra_title, 'status', r.status, 'createdAt', r.created_at
        ) order by r.created_at)
        from public.extra_requests r
        where r.stay_id = s.id
      ), '[]'::jsonb)
    ))
  from s
  join public.properties p on p.id = s.property_id
  where p.status = 'published' and p_token ~ '^[a-f0-9]{32}$';
$$;

-- Cleaner link: also when the next guests expect to arrive (no names).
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
        'nextCheckIn', nx.check_in,
        'nextArrivalTime', nx.arrival_eta,
        'nextGuests', nx.guest_count
      ) order by st.check_out)
      from (
        select * from public.stays
        where property_id = p.id and ignored_at is null
          and check_out >= (now() at time zone 'Europe/Oslo')::date - 1
        order by check_out
        limit 12
      ) st
      left join lateral (
        select n.check_in, n.arrival_eta, n.guest_count from public.stays n
        where n.property_id = p.id and n.check_in >= st.check_out and n.id <> st.id and n.ignored_at is null
        order by n.check_in
        limit 1
      ) nx on true
    ), '[]'::jsonb)
  )
  from public.properties p
  where p.cleaner_enabled and p.cleaner_token = p_token and p_token ~ '^[a-f0-9]{32}$';
$$;

revoke all on function public.get_stay_guide(text, text) from public;
revoke all on function public.get_cleaner_view(text) from public;
grant execute on function public.get_stay_guide(text, text) to anon, authenticated, service_role;
grant execute on function public.get_cleaner_view(text) to anon, authenticated, service_role;
