-- Avoid recursive RLS evaluation when organization policies inspect membership.
create or replace function public.api_is_org_member(target_org uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.api_organization_members m
    where m.organization_id = target_org
      and m.user_id = auth.uid()
  );
$$;

create or replace function public.api_is_org_admin(target_org uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.api_organization_members m
    where m.organization_id = target_org
      and m.user_id = auth.uid()
      and m.role in ('owner','admin')
  );
$$;

revoke all on function public.api_is_org_member(uuid) from public;
revoke all on function public.api_is_org_admin(uuid) from public;
grant execute on function public.api_is_org_member(uuid) to authenticated;
grant execute on function public.api_is_org_admin(uuid) to authenticated;

drop policy if exists "members can view their organizations" on public.api_organizations;
create policy "members can view their organizations"
on public.api_organizations for select to authenticated
using (public.api_is_org_member(id));

drop policy if exists "owners and admins can update organizations" on public.api_organizations;
create policy "owners and admins can update organizations"
on public.api_organizations for update to authenticated
using (public.api_is_org_admin(id))
with check (public.api_is_org_admin(id));

drop policy if exists "members can view organization membership" on public.api_organization_members;
create policy "members can view organization membership"
on public.api_organization_members for select to authenticated
using (public.api_is_org_member(organization_id));

drop policy if exists "members can view organization applications" on public.api_applications;
create policy "members can view organization applications"
on public.api_applications for select to authenticated
using (public.api_is_org_member(organization_id));

drop policy if exists "owners and admins can create applications" on public.api_applications;
create policy "owners and admins can create applications"
on public.api_applications for insert to authenticated
with check (created_by = auth.uid() and public.api_is_org_admin(organization_id));

drop policy if exists "owners and admins can update applications" on public.api_applications;
create policy "owners and admins can update applications"
on public.api_applications for update to authenticated
using (public.api_is_org_admin(organization_id))
with check (public.api_is_org_admin(organization_id));
