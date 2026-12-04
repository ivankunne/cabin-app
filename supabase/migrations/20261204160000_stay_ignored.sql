-- ════════════════════════════════════════════════════════════════════════
-- "Not a booking": hosts can hide imported calendar dates that aren't real
-- stays (e.g. dates they blocked themselves on Booking.com). Hidden stays
-- stay hidden on later syncs, have no guest link and aren't shown to cleaners.
-- ════════════════════════════════════════════════════════════════════════

alter table public.stays add column ignored_at timestamptz;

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
      'upcoming', s.today < s.check_in - 1
    ))
  from s
  join public.properties p on p.id = s.property_id
  where p.status = 'published' and p_token ~ '^[a-f0-9]{32}$';
$$;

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
          where n.property_id = p.id and n.check_in >= st.check_out and n.id <> st.id and n.ignored_at is null
        )
      ) order by st.check_out)
      from (
        select * from public.stays
        where property_id = p.id and ignored_at is null
          and check_out >= (now() at time zone 'Europe/Oslo')::date - 1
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
