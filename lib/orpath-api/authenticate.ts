import "server-only";
import { hashApiSecret } from "@/lib/orpath-api/keys";
import { supabaseAdmin } from "@/lib/orpath-api/supabase-admin";

type StoredKey = {
  id: string;
  application_id: string;
  status: "active" | "revoked";
  scopes: string[];
  expires_at: string | null;
  application: { organization_id: string; status: string } | null;
};
type Organization = { status: string };

export type ApiKeyContext = { keyId: string; applicationId: string; organizationId: string; scopes: string[] };

export async function authenticateOrPathApiKey(authorization: string | null, requiredScope: string): Promise<ApiKeyContext | null> {
  const match = authorization?.match(/^Bearer\s+(orp_live_[A-Za-z0-9_-]+)$/);
  if (!match) return null;
  const hash = hashApiSecret(match[1]);
  const rows = await supabaseAdmin<StoredKey[]>(
    `api_keys?key_hash=eq.${hash}&select=id,application_id,status,scopes,expires_at,application:api_applications(organization_id,status)&limit=1`
  );
  const key = rows[0];
  if (!key || key.status !== "active" || !key.application || key.application.status !== "active") return null;
  if (key.expires_at && new Date(key.expires_at).getTime() <= Date.now()) return null;
  if (!key.scopes.includes(requiredScope)) return null;
  const organizations = await supabaseAdmin<Organization[]>(
    `api_organizations?id=eq.${encodeURIComponent(key.application.organization_id)}&select=status&limit=1`
  );
  if (organizations[0]?.status !== "active") return null;
  void supabaseAdmin(`api_keys?id=eq.${encodeURIComponent(key.id)}`, {
    method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ last_used_at: new Date().toISOString() })
  }).catch(() => undefined);
  return { keyId: key.id, applicationId: key.application_id, organizationId: key.application.organization_id, scopes: key.scopes };
}
