import { NextRequest, NextResponse } from "next/server";
import { createApiSecret } from "@/lib/orpath-api/keys";
import { getAuthenticatedUser, isApiDatabaseConfigured, supabaseAdmin } from "@/lib/orpath-api/supabase-admin";

export const dynamic = "force-dynamic";
type Application = { id: string; organization_id: string; status: string };
type Organization = { status: string };
type Membership = { role: string };
type ApiKey = { id: string; label: string; key_prefix: string; scopes: string[]; status: string; expires_at: string | null; last_used_at: string | null; created_at: string };

function fail(message: string, status: number) {
  return NextResponse.json({ error: { message } }, { status, headers: { "Cache-Control": "no-store" } });
}

async function authorize(request: NextRequest, applicationId: string) {
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return { error: fail("A valid OrPath developer session is required.", 401) } as const;
  const user = await getAuthenticatedUser(token);
  if (!user) return { error: fail("Your developer session is invalid or expired.", 401) } as const;
  const applications = await supabaseAdmin<Application[]>(
    `api_applications?id=eq.${encodeURIComponent(applicationId)}&select=id,organization_id,status&limit=1`
  );
  const application = applications[0];
  if (!application) return { error: fail("Application not found.", 404) } as const;
  const memberships = await supabaseAdmin<Membership[]>(
    `api_organization_members?organization_id=eq.${encodeURIComponent(application.organization_id)}&user_id=eq.${encodeURIComponent(user.id)}&select=role&limit=1`
  );
  if (!memberships[0] || !["owner", "admin"].includes(memberships[0].role)) {
    return { error: fail("You do not have permission to manage this application's keys.", 403) } as const;
  }
  if (application.status !== "active") return { error: fail("This application must be approved and active before keys can be issued.", 409) } as const;
  const organizations = await supabaseAdmin<Organization[]>(
    `api_organizations?id=eq.${encodeURIComponent(application.organization_id)}&select=status&limit=1`
  );
  if (organizations[0]?.status !== "active") return { error: fail("This partner organization must be approved and active before API keys can be issued.", 409) } as const;
  return { user, application } as const;
}

export async function GET(request: NextRequest, context: { params: Promise<{ applicationId: string }> }) {
  try {
    if (!isApiDatabaseConfigured()) return fail("Developer access is not configured yet.", 503);
    const { applicationId } = await context.params;
    const access = await authorize(request, applicationId);
    if ("error" in access) return access.error;
    const keys = await supabaseAdmin<ApiKey[]>(
      `api_keys?application_id=eq.${encodeURIComponent(applicationId)}&select=id,label,key_prefix,scopes,status,expires_at,last_used_at,created_at&order=created_at.desc`
    );
    return NextResponse.json({ data: keys }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return fail("Unable to retrieve API keys right now.", 503);
  }
}

export async function POST(request: NextRequest, context: { params: Promise<{ applicationId: string }> }) {
  try {
    if (!isApiDatabaseConfigured()) return fail("Developer access is not configured yet.", 503);
    const { applicationId } = await context.params;
    const access = await authorize(request, applicationId);
    if ("error" in access) return access.error;
    const body = await request.json().catch(() => null);
    const label = typeof body?.label === "string" ? body.label.trim() : "";
    const scopes: unknown[] = Array.isArray(body?.scopes) ? body.scopes : ["scripture:read"];
    const allowed = new Set(["scripture:read", "content:read", "usage:read"]);
    if (label.length < 2 || label.length > 80) return fail("Key label must be between 2 and 80 characters.", 400);
    if (!scopes.length || scopes.some((scope) => typeof scope !== "string" || !allowed.has(scope))) {
      return fail("One or more requested scopes are not supported.", 400);
    }
    const { secret, prefix, hash } = createApiSecret();
    const keys = await supabaseAdmin<ApiKey[]>("api_keys?select=id,label,key_prefix,scopes,status,expires_at,last_used_at,created_at", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify([{ application_id: applicationId, label, key_prefix: prefix, key_hash: hash, scopes, created_by: access.user.id }]),
    });
    const key = keys[0];
    await supabaseAdmin("api_audit_logs", {
      method: "POST", headers: { Prefer: "return=minimal" },
      body: JSON.stringify([{ organization_id: access.application.organization_id, actor_user_id: access.user.id, action: "api_key.created", resource_type: "api_key", resource_id: key.id, metadata: { label, scopes } }]),
    }).catch(() => undefined);
    return NextResponse.json({ data: { ...key, secret, warning: "Copy this key now. It will not be shown again." } }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return fail("Unable to create an API key. Check the database migration and server configuration.", 503);
  }
}
