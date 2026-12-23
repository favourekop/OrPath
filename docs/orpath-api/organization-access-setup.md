# OrPath API — organization access foundation

## Server environment

Configure only in Vercel project environment settings:
- NEXT_PUBLIC_SUPABASE_URL
- SUPABASE_SERVICE_ROLE_KEY

Never expose the service-role key in browser code, public files, client bundles, screenshots, or logs.

## Database migration

Review and apply supabase/migrations/202612230001_orpath_api_foundation.sql to a non-production Supabase environment first. It creates isolated api_* tables and enables RLS.

## Key lifecycle

- Secrets use 256 bits of cryptographic randomness.
- Only SHA-256 hashes and a short lookup prefix are stored.
- The raw secret is returned once.
- Key listing never returns the raw secret.
- Key revocation, API-key request authentication, rate limiting, usage metering and billing are subsequent work.

## Current limitations

Organization and application self-service creation are not yet exposed. New applications default to pending. An owner-membership onboarding RPC must be implemented before self-service organization creation. Scripture distribution remains disabled pending written licensing approval.
