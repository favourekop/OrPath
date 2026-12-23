import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, isApiDatabaseConfigured, supabaseAdmin } from "@/lib/orpath-api/supabase-admin";

export const dynamic = "force-dynamic";

type KeyRecord = { id: string; application_id: string; status: string };
type Application = { organization_id: string };
type Membership = { role: string };

function fail(message: string, status: number) {
  return NextResponse.json({ error: { message } }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest, context: { params: Promise<{ applicationId: string; keyId: string }> }) {
  try {
    if (!isApiDatabaseConfigured()) return fail("Developer access is not configured yet.", 503);
    const token = request.headers.get("authorization")?.match(/^Bearer\\s+(.+)$/i)?.[1];
    if (!token) return fail("A valid OrPath developer session is required.", 401);
    const user = await getAuthenticatedUser(token);
    if (!user) return fail("Your developer session is invalid or expired.", 401);

    const { applicationId, keyId } = await context.params;
    const keys = await supabaseAdmin<KeyRecord[]>(
      `api_keys?id=eq.${encodeURIComponent(keyId)}&application_id=eq.${encodeURIComponent(applicationId)}&select=id,application_id,status&limit=1`
    );
    if (!keys[0]) return fail("API key not found.", 404);
    const apps = await supabaseAdmin<Application[]>(
      `api_applications?id=eq.${encodeURIComponent(applicationId)}&select=organization_id&limit=1`
    );
    if (!apps[0]) return fail("Application not found.", 404);
    const memberships = await supabaseAdmin<Membership[]>(
      `api_organization_members?organization_id=eq.${encodeURIComponent(apps[0].organization_id)}&user_id=eq.${encodeURIComponent(user.id)}&select=role&limit=1`
    );
    if (!memberships[0] || !["owner", "admin"].includes(memberships[0].role)) {
      return fail("You do not have permission to revoke this key.", 403);
    }
    if (keys[0].status === "revoked") return NextResponse.json({ data: { id: keyId, status: "revoked" } });

    await supabaseAdmin(
      `api_keys?id=eq.${encodeURIComponent(keyId)}&application_id=eq.${encodeURIComponent(applicationId)}`,
      { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ status: "revoked", revoked_at: new Date().toISOString() }) }
    );
    await supabaseAdmin("api_audit_logs", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify([{ organization_id: apps[0].organization_id, actor_user_id: user.id, action: "api_key.revoked", resource_type: "api_key", resource_id: keyId }]),
    }).catch(() => undefined);
    return NextResponse.json({ data: { id: keyId, status: "revoked" } }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return fail("Unable to revoke the API key right now.", 503);
  }
}
