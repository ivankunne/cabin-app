-- ════════════════════════════════════════════════════════════════════════
-- Explicit API-role privileges.
--
-- Current Supabase projects do not grant table privileges to the API roles
-- by default. Grant exactly what each role needs; RLS still decides which
-- rows are visible. `anon` gets nothing — guests go through
-- public.get_guest_guide() only.
-- ════════════════════════════════════════════════════════════════════════

-- Server-side writes (guest signals) and admin tasks. Bypasses RLS.
grant select, insert, update, delete on
  public.profiles, public.organizations, public.organization_members,
  public.properties, public.knowledge_items, public.property_photos,
  public.guest_questions, public.guest_feedback, public.guest_events
to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Signed-in hosts (RLS-scoped to their organisation).
grant select, update on public.profiles to authenticated;
grant select, update on public.organizations to authenticated;
grant select on public.organization_members to authenticated;
grant select, insert, update, delete on public.properties to authenticated;
grant select, insert, update, delete on public.knowledge_items to authenticated;
grant select, insert, update, delete on public.property_photos to authenticated;
grant select on public.guest_questions to authenticated;
grant select, update, delete on public.guest_feedback to authenticated;
grant select on public.guest_events to authenticated;

-- Helpers used inside RLS policies run as the calling role.
grant execute on function public.is_org_member(uuid) to authenticated, service_role;
grant execute on function public.has_org_role(uuid, public.member_role[]) to authenticated, service_role;
grant execute on function public.storage_object_org(text) to authenticated, service_role;
