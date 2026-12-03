-- ════════════════════════════════════════════════════════════════════════
-- Feedback from hosts to the Hostwell team ("Gi tilbakemelding").
-- Hosts can only add their own feedback; nobody reads it through the API
-- except the service role (the team).
-- ════════════════════════════════════════════════════════════════════════

create table public.host_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  organization_id uuid references public.organizations (id) on delete cascade,
  email text check (char_length(email) <= 320),
  message text not null check (char_length(message) between 1 and 4000),
  page text check (char_length(page) <= 300),
  created_at timestamptz not null default now()
);

create index host_feedback_created_idx on public.host_feedback (created_at desc);

alter table public.host_feedback enable row level security;
revoke all on public.host_feedback from anon;
grant insert on public.host_feedback to authenticated;
grant select, insert, update, delete on public.host_feedback to service_role;

create policy "host feedback: members add their own" on public.host_feedback
  for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_org_member(organization_id));
