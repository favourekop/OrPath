# OrPath API — partner and Super Admin setup

## Environment

Configure these in Vercel project environment settings only:
- NEXT_PUBLIC_SUPABASE_URL
- SUPABASE_ANON_KEY (server-side sign-in; the public anon key is safe to use server-side)
- SUPABASE_SERVICE_ROLE_KEY (server-only; never expose in a browser or public repository)
- ORPATH_SUPER_ADMIN_USER_IDS (comma-separated Supabase Auth user UUIDs authorised as OrPath Super Admin)\n- ORPATH_PARTNER_SCRIPTURE_ENABLED=false by default; only set true after written provider licensing approval

Do not use emails as the Super Admin allowlist. Resolve and verify the actual Supabase Auth user UUIDs. Keep the allowlist empty until the correct owner account is confirmed.

## Migrations

Review and apply to a non-production Supabase project first, in order:

1. supabase/migrations/202612230001_orpath_api_foundation.sql
2. supabase/migrations/202612230002_fix_organization_rls_helpers.sql
3. supabase/migrations/202612230003_orpath_api_entitlements.sql

Back up the database and validate policies before production application.

## Storefront and portals

- / — public OrPath ecosystem storefront
- /bible — existing OrPath Bible app experience (preserved from the former homepage)
- /developers — public OrPath API information
- /developers/portal — partner developer workspace
- /admin — OrPath Super Admin console
- /developers/docs — API documentation

## Partner onboarding

Partners sign in through Supabase Auth, create an organisation, and register applications. New organisations and applications are pending by default. Only the OrPath Super Admin can activate or suspend either. API keys can only be issued when both organisation and application are active.

## Commercial entitlement model

- Base access includes one Bible translation.
- Additional translations are premium.
- Other API features are premium unless explicitly included by OrPath.
- Translation and feature entitlements are assigned by OrPath Super Admin.
- Price amounts and billing intervals remain unset until OrPath approves commercial pricing.
- A subscription or entitlement schema exists; automatic payment collection and content delivery enforcement are not yet complete.

## Super Admin governance

The /admin console uses Supabase Auth sign-in and verifies the authenticated user UUID against ORPATH_SUPER_ADMIN_USER_IDS on every privileged server request. Partner accounts cannot access the administration endpoints. The service-role key is never sent to the browser.

## Current implementation boundaries

The API currently has organisation, application, API-key lifecycle, partner credential verification, entitled translation listing, Scripture chapter and Scripture search route foundations. Partner Scripture endpoints remain disabled until the provider licensing flag is explicitly enabled. The portal pages are connected to these routes but require the environment and migrations above. Scripture delivery, translation selection enforcement at content endpoints, billing automation, usage metering, alerting and complete entitlement management remain subsequent implementation work. The Scripture endpoints check the application’s active translation entitlement and are disabled unless ORPATH_PARTNER_SCRIPTURE_ENABLED=true. No Bible translation should be distributed to partners until the relevant licence and provider terms are confirmed in writing.
