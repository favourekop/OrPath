-- OrPath API commercial entitlements. All entitlement changes are OrPath Super Admin controlled.
create table if not exists public.api_plan_catalog (
  id uuid primary key default gen_random_uuid(),
  plan_code text not null unique check (plan_code in ('base','premium')),
  name text not null,
  included_translation_limit integer,
  premium_features_enabled boolean not null default false,
  price_amount numeric(12,2),
  currency text,
  billing_interval text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.api_plan_catalog (plan_code,name,included_translation_limit,premium_features_enabled)
values ('base','Base',1,false),('premium','Premium',null,true)
on conflict (plan_code) do update set
  name=excluded.name,
  included_translation_limit=excluded.included_translation_limit,
  premium_features_enabled=excluded.premium_features_enabled;

create table if not exists public.api_subscriptions (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.api_applications(id) on delete cascade,
  plan_code text not null references public.api_plan_catalog(plan_code),
  status text not null default 'pending' check (status in ('pending','active','suspended','cancelled','expired')),
  approved_by uuid references auth.users(id) on delete set null,
  current_period_start timestamptz,
  current_period_end timestamptz,
  external_reference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.api_translation_entitlements (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.api_applications(id) on delete cascade,
  translation_code text not null,
  access_tier text not null default 'base' check (access_tier in ('base','premium')),
  status text not null default 'pending' check (status in ('pending','active','revoked')),
  granted_by uuid references auth.users(id) on delete set null,
  granted_at timestamptz,
  created_at timestamptz not null default now(),
  unique(application_id,translation_code)
);

create table if not exists public.api_feature_entitlements (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.api_applications(id) on delete cascade,
  feature_code text not null,
  status text not null default 'pending' check (status in ('pending','active','revoked')),
  granted_by uuid references auth.users(id) on delete set null,
  granted_at timestamptz,
  created_at timestamptz not null default now(),
  unique(application_id,feature_code)
);

create index if not exists api_subscriptions_status_idx on public.api_subscriptions(status);
create index if not exists api_translation_entitlements_app_idx on public.api_translation_entitlements(application_id,status);
create index if not exists api_feature_entitlements_app_idx on public.api_feature_entitlements(application_id,status);

alter table public.api_plan_catalog enable row level security;
alter table public.api_subscriptions enable row level security;
alter table public.api_translation_entitlements enable row level security;
alter table public.api_feature_entitlements enable row level security;

create policy "no direct plan catalog access" on public.api_plan_catalog for all to authenticated using (false) with check (false);
create policy "no direct subscription access" on public.api_subscriptions for all to authenticated using (false) with check (false);
create policy "no direct translation entitlement access" on public.api_translation_entitlements for all to authenticated using (false) with check (false);
create policy "no direct feature entitlement access" on public.api_feature_entitlements for all to authenticated using (false) with check (false);

comment on table public.api_plan_catalog is 'Commercial plan definitions. Price fields intentionally remain unset until OrPath approves pricing.';
comment on table public.api_translation_entitlements is 'Translation access is explicitly assigned and controlled by OrPath Super Admin.';
comment on table public.api_feature_entitlements is 'Premium feature access is explicitly assigned and controlled by OrPath Super Admin.';
