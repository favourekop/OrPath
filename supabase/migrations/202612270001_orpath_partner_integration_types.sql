-- Extend OrPath API partner coverage to worship and gospel broadcasting software.
alter table public.api_organizations
  drop constraint if exists api_organizations_organization_type_check;

alter table public.api_organizations
  add constraint api_organizations_organization_type_check
  check (organization_type in ('publisher','church','ministry','developer','education','worship_software','broadcaster','other'));

alter table public.api_applications
  add column if not exists integration_type text not null default 'other';

alter table public.api_applications
  drop constraint if exists api_applications_integration_type_check;

alter table public.api_applications
  add constraint api_applications_integration_type_check
  check (integration_type in (
    'bible_app',
    'devotional_platform',
    'church_management',
    'worship_presentation',
    'gospel_broadcasting',
    'ministry_website',
    'other'
  ));

create index if not exists api_applications_integration_type_idx
  on public.api_applications(integration_type);

comment on column public.api_applications.integration_type is
  'Partner integration category used for onboarding, support, entitlement policies and reporting.';
