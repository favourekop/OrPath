-- OrPath API foundation schema. Review and test before production application.
create extension if not exists pgcrypto;

create table if not exists public.api_organizations (
 id uuid primary key default gen_random_uuid(),
 name text not null check (char_length(trim(name)) between 2 and 120),
 slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 organization_type text not null default 'publisher' check (organization_type in ('publisher','church','ministry','developer','education','other')),
 status text not null default 'pending' check (status in ('pending','active','suspended','closed')),
 created_by uuid not null references auth.users(id) on delete restrict,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table if not exists public.api_organization_members (
 organization_id uuid not null references public.api_organizations(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null default 'member' check (role in ('owner','admin','developer','analyst','member')),
 created_at timestamptz not null default now(),
 primary key (organization_id,user_id)
);

create table if not exists public.api_applications (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.api_organizations(id) on delete cascade,
 name text not null check (char_length(trim(name)) between 2 and 120),
 description text,
 environment text not null default 'development' check (environment in ('development','staging','production')),
 status text not null default 'pending' check (status in ('pending','active','suspended','archived')),
 website_url text,
 created_by uuid not null references auth.users(id) on delete restrict,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists api_applications_org_idx on public.api_applications(organization_id);

create table if not exists public.api_keys (
 id uuid primary key default gen_random_uuid(),
 application_id uuid not null references public.api_applications(id) on delete cascade,
 label text not null check (char_length(trim(label)) between 2 and 80),
 key_prefix text not null unique,
 key_hash text not null unique,
 scopes text[] not null default array['scripture:read']::text[],
 status text not null default 'active' check (status in ('active','revoked')),
 expires_at timestamptz,
 last_used_at timestamptz,
 created_by uuid not null references auth.users(id) on delete restrict,
 created_at timestamptz not null default now(),
 revoked_at timestamptz,
 check (expires_at is null or expires_at > created_at)
);
create index if not exists api_keys_application_idx on public.api_keys(application_id);
create index if not exists api_keys_status_idx on public.api_keys(status);

create table if not exists public.api_usage_events (
 id bigint generated always as identity primary key,
 api_key_id uuid references public.api_keys(id) on delete set null,
 application_id uuid references public.api_applications(id) on delete set null,
 organization_id uuid references public.api_organizations(id) on delete set null,
 route text not null,
 method text not null,
 status_code integer not null,
 duration_ms integer not null check (duration_ms >= 0),
 occurred_at timestamptz not null default now()
);
create index if not exists api_usage_org_time_idx on public.api_usage_events(organization_id,occurred_at desc);
create index if not exists api_usage_key_time_idx on public.api_usage_events(api_key_id,occurred_at desc);

create table if not exists public.api_audit_logs (
 id bigint generated always as identity primary key,
 organization_id uuid references public.api_organizations(id) on delete set null,
 actor_user_id uuid references auth.users(id) on delete set null,
 action text not null,
 resource_type text not null,
 resource_id text,
 metadata jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);
create index if not exists api_audit_org_time_idx on public.api_audit_logs(organization_id,created_at desc);

create or replace function public.api_set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;
drop trigger if exists api_organizations_updated_at on public.api_organizations;
create trigger api_organizations_updated_at before update on public.api_organizations for each row execute function public.api_set_updated_at();
drop trigger if exists api_applications_updated_at on public.api_applications;
create trigger api_applications_updated_at before update on public.api_applications for each row execute function public.api_set_updated_at();

alter table public.api_organizations enable row level security;
alter table public.api_organization_members enable row level security;
alter table public.api_applications enable row level security;
alter table public.api_keys enable row level security;
alter table public.api_usage_events enable row level security;
alter table public.api_audit_logs enable row level security;

create policy "members can view their organizations" on public.api_organizations for select to authenticated
using (exists (select 1 from public.api_organization_members m where m.organization_id=id and m.user_id=auth.uid()));

create policy "owners can create organizations" on public.api_organizations for insert to authenticated
with check (created_by=auth.uid());

create policy "owners and admins can update organizations" on public.api_organizations for update to authenticated
using (exists (select 1 from public.api_organization_members m where m.organization_id=id and m.user_id=auth.uid() and m.role in ('owner','admin')))
with check (exists (select 1 from public.api_organization_members m where m.organization_id=id and m.user_id=auth.uid() and m.role in ('owner','admin')));

create policy "members can view organization membership" on public.api_organization_members for select to authenticated
using (exists (select 1 from public.api_organization_members self where self.organization_id=api_organization_members.organization_id and self.user_id=auth.uid()));

create policy "members can view organization applications" on public.api_applications for select to authenticated
using (exists (select 1 from public.api_organization_members m where m.organization_id=api_applications.organization_id and m.user_id=auth.uid()));

create policy "owners and admins can create applications" on public.api_applications for insert to authenticated
with check (created_by=auth.uid() and exists (select 1 from public.api_organization_members m where m.organization_id=api_applications.organization_id and m.user_id=auth.uid() and m.role in ('owner','admin')));

create policy "owners and admins can update applications" on public.api_applications for update to authenticated
using (exists (select 1 from public.api_organization_members m where m.organization_id=api_applications.organization_id and m.user_id=auth.uid() and m.role in ('owner','admin')))
with check (exists (select 1 from public.api_organization_members m where m.organization_id=api_applications.organization_id and m.user_id=auth.uid() and m.role in ('owner','admin')));

-- Secret hashes and operational telemetry are service-role only.
create policy "no direct api key access" on public.api_keys for all to authenticated using (false) with check (false);
create policy "no direct usage access" on public.api_usage_events for all to authenticated using (false) with check (false);
create policy "no direct audit access" on public.api_audit_logs for all to authenticated using (false) with check (false);

comment on table public.api_keys is 'Only SHA-256 hashes are stored. Raw API secrets are shown once.';
comment on table public.api_usage_events is 'Append-only request accounting, accessed through server-side organization-scoped APIs.';
