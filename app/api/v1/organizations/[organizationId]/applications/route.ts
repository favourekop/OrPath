import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, isApiDatabaseConfigured, supabaseAdmin } from "@/lib/orpath-api/supabase-admin";

export const dynamic = "force-dynamic";

type Membership = { role: string };
type Application = { id: string; organization_id: string; name: string; description: string | null; integration_type: string; environment: string; status: string; created_at: string };

function fail(message: string, status: number) {
  return NextResponse.json({ error: { message } }, { status, headers: { "Cache-Control": "no-store" } });
}

async function authorize(request: NextRequest, organizationId: string) {
  const token = request.headers.get("authorization")?.match(/^Bearer\\s+(.+)$/i)?.[1];
  if (!token) return null;
  const user = await getAuthenticatedUser(token);
  if (!user) return null;
  const memberships = await supabaseAdmin<Membership[]>(
    `api_organization_members?organization_id=eq.${encodeURIComponent(organizationId)}&user_id=eq.${encodeURIComponent(user.id)}&select=role&limit=1`
  );
  if (!memberships[0] || !["owner", "admin"].includes(memberships[0].role)) return null;
  return user;
}

export async function GET(request: NextRequest, context: { params: Promise<{ organizationId: string }> }) {
  try {
    if (!isApiDatabaseConfigured()) return fail("Developer access is not configured yet.", 503);
    const { organizationId } = await context.params;
    const user = await authorize(request, organizationId);
    if (!user) return fail("A valid owner or administrator session is required.", 401);
    const applications = await supabaseAdmin<Application[]>(
      `api_applications?organization_id=eq.${encodeURIComponent(organizationId)}&select=id,organization_id,name,description,integration_type,environment,status,created_at&order=created_at.desc`
    );
    return NextResponse.json({ data: applications }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return fail("Unable to retrieve applications right now.", 503);
  }
}

export async function POST(request: NextRequest, context: { params: Promise<{ organizationId: string }> }) {
  try {
    if (!isApiDatabaseConfigured()) return fail("Developer access is not configured yet.", 503);
    const { organizationId } = await context.params;
    const user = await authorize(request, organizationId);
    if (!user) return fail("A valid owner or administrator session is required.", 401);
    const body = await request.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const description = typeof body?.description === "string" ? body.description.trim().slice(0, 500) : null;
    const environment = ["development", "staging", "production"].includes(body?.environment) ? body.environment : "development";
    const integrationTypes = new Set(["bible_app", "devotional_platform", "church_management", "worship_presentation", "gospel_broadcasting", "ministry_website", "other"]);
    const integrationType = integrationTypes.has(body?.integration_type) ? body.integration_type : "other";
    const websiteUrl = typeof body?.website_url === "string" ? body.website_url.trim() : null;
    if (name.length < 2 || name.length > 120) return fail("Application name must be between 2 and 120 characters.", 400);
    if (websiteUrl && (!/^https:\/\//i.test(websiteUrl) || websiteUrl.length > 300)) return fail("Website URL must be a valid HTTPS URL.", 400);

    const applications = await supabaseAdmin<Application[]>("api_applications?select=id,organization_id,name,description,environment,status,created_at", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify([{ organization_id: organizationId, name, description, integration_type: integrationType, environment, website_url: websiteUrl, created_by: user.id }]),
    });
    const application = applications[0];
    await supabaseAdmin("api_audit_logs", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify([{ organization_id: organizationId, actor_user_id: user.id, action: "application.created", resource_type: "application", resource_id: application.id, metadata: { environment, integration_type: integrationType } }]),
    }).catch(() => undefined);
    return NextResponse.json({ data: application }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return fail("Unable to create the application right now.", 503);
  }
}
