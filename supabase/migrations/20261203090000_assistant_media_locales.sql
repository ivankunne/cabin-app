-- ════════════════════════════════════════════════════════════════════════
-- Assistant learning, answer feedback, more guest languages, entry photos.
-- Backward compatible with the previous app version (additive only).
-- ════════════════════════════════════════════════════════════════════════

-- ─── Learning from gaps ─────────────────────────────────────────────────
-- Guest phrasings the host linked to an entry ("Kan vi ta med hund?" →
-- Husregler). The assistant treats them as strong matches.
alter table public.knowledge_items
  add column question_aliases text[] not null default '{}'
    check (cardinality(question_aliases) <= 50);

-- A gap question the host has answered or linked is resolved.
alter table public.guest_questions
  add column resolved_item_id uuid references public.knowledge_items (id) on delete set null,
  add column helpful boolean;

grant update (resolved_item_id) on public.guest_questions to authenticated;
create policy "questions: members resolve" on public.guest_questions
  for update to authenticated
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));

-- ─── Photos on entries ──────────────────────────────────────────────────
-- Stored in the property-photos bucket under {org}/{property}/items/…, so
-- the existing storage policies apply.
alter table public.knowledge_items
  add column image_path text check (char_length(image_path) <= 300),
  add column image_alt text check (char_length(image_alt) <= 300),
  add column image_width integer check (image_width > 0),
  add column image_height integer check (image_height > 0);

-- ─── More guest languages ───────────────────────────────────────────────
alter table public.knowledge_translations drop constraint knowledge_translations_locale_check;
alter table public.knowledge_translations
  add constraint knowledge_translations_locale_check check (locale in ('en', 'de', 'nl', 'fr', 'es'));
alter table public.property_translations drop constraint property_translations_locale_check;
alter table public.property_translations
  add constraint property_translations_locale_check check (locale in ('en', 'de', 'nl', 'fr', 'es'));

-- ─── Guest guide: include aliases and entry photos ──────────────────────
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
    ), '[]'::jsonb)
  )
  from public.properties p
  where p.slug = p_slug
    and (
      p.status = 'published'
      or (p_preview and p.status = 'draft' and public.is_org_member(p.organization_id))
    );
$$;
