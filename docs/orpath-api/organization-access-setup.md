# OrPath API — organization access foundation

## Server environment

Configure only in Vercel project environment settings:
- NEXT_PUBLIC_SUPABASE_URL
- SUPABASE_SERVICE_ROLE_KEY

Never expose the service-role key in browser code, public files, client bundles, screenshots, or logs. Do not use the service-role key as a browser authentication token.

## Database migrations

Review and apply both migrations to a non-production Supabase environment first:

1. supabase/migrations/202612230001_orpath_api_foundation.sql
2. supabase/migrations/202612230002_fix_organization_rls_helpers.sql

They create isolated organization, membership, application, API-key, usage and audit tables; enable RLS; and install non-recursive organization membership helpers. Do not apply to production before staging validation and backup.

## Implemented server routes

- GET/POST /api/v1/organizations
- GET/POST /api/v1/organizations/{organizationId}/applications
- GET/POST /api/v1/applications/{applicationId}/keys
- POST /api/v1/applications/{applicationId}/keys/{keyId}/revoke
- GET /api/v1/partner/status

Developer management routes require a valid Supabase user access token in the Authorization bearer header. Partner status requires an active OrPath application key with the scripture:read scope.

## Key lifecycle

- Secrets use 256 bits of cryptographic randomness.
- Only SHA-256 hashes and a short lookup prefix are stored.
- The raw secret is returned once.
- Key listing never returns the raw secret.
- Revoked and expired keys are rejected by partner authentication.
- Applications default to pending and cannot issue keys until an administrator activates them.

## Current limitations

- Developer sign-in UI and self-service organization onboarding UI are not yet connected.
- Admin application approval UI is not yet implemented.
- Rate limiting, full usage metering, billing, and operational alerts are not yet implemented.
- Partner status verifies credentials but does not yet serve Bible content.
- Scripture distribution remains disabled pending written provider and translation licensing approval.
