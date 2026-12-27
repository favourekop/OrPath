import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, isApiDatabaseConfigured, supabaseAdmin } from "@/lib/orpath-api/supabase-admin";

export const dynamic = "force-dynamic";

type Organization = { id: string; name: string; slug: string; organization_type: string; status: string; created_at: string };
type Membership = { organization_id: string; role: string };

function fail(message: string, status: number) {
  return NextResponse.json({ error: { message } }, { status, headers: { "Cache-Control": "no-store" } });
}

async function userFromRequest(request: NextRequest) {
  const token = request.headers.get("authorization")?.match(/^Bearer\\s+(.+)$/i)?.[1];
  if (!token) return null;
  return getAuthenticatedUser(token);
}

export async function GET(request: NextRequest) {
  try {
    if (!isApiDatabaseConfigured()) return fail("Developer access is not configured yet.", 503);
    const user = await userFromRequest(request);
    if (!user) return fail("A valid OrPath developer session is required.", 401);
    const memberships = await supabaseAdmin<Membership[]>(
      `api_organization_members?user_id=eq.${encodeURIComponent(user.id)}&select=organization_id,role`
    );
    if (!memberships.length) return NextResponse.json({ data: [] }, { headers: { "Cache-Control": "no-store" } });
    const ids = memberships.map((item) => item.organization_id).join(",");
    const organizations = await supabaseAdmin<Organization[]>(
      `api_organizations?id=in.(${ids})&select=id,name,slug,organization_type,status,created_at&order=created_at.desc`
    );
    const roles = new Map(memberships.map((item) => [item.organization_id, item.role]));
    return NextResponse.json({ data: organizations.map((item) => ({ ...item, role: roles.get(item.id) })) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return fail("Unable to retrieve organizations right now.", 503);
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!isApiDatabaseConfigured()) return fail("Developer access is not configured yet.", 503);
    const user = await userFromRequest(request);
    if (!user) return fail("A valid OrPath developer session is required.", 401);
    const body = await request.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const slug = typeof body?.slug === "string" ? body.slug.trim().toLowerCase() : "";
    const types = new Set(["publisher", "church", "ministry", "developer", "education", "worship_software", "broadcaster", "other"]);
    const organizationType = types.has(body?.organization_type) ? body.organization_type : "publisher";
    if (name.length < 2 || name.length > 120) return fail("Organization name must be between 2 and 120 characters.", 400);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 80) return fail("Use a URL-friendly organization slug.", 400);

    const created = await supabaseAdmin<Organization[]>("api_organizations?select=id,name,slug,organization_type,status,created_at", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify([{ name, slug, organization_type: organizationType, created_by: user.id }]),
    });
    const organization = created[0];
    try {
      await supabaseAdmin("api_organization_members", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify([{ organization_id: organization.id, user_id: user.id, role: "owner" }]),
      });
    } catch (error) {
      await supabaseAdmin(`api_organizations?id=eq.${encodeURIComponent(organization.id)}`, { method: "DELETE" }).catch(() => undefined);
      throw error;
    }
    await supabaseAdmin("api_audit_logs", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify([{ organization_id: organization.id, actor_user_id: user.id, action: "organization.created", resource_type: "organization", resource_id: organization.id }]),
    }).catch(() => undefined);
    return NextResponse.json({ data: { ...organization, role: "owner" } }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (/23505|duplicate key/i.test(message)) return fail("That organization slug is already in use.", 409);
    return fail("Unable to create the organization. Check the database migration and server configuration.", 503);
  }
}
