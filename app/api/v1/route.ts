import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    {
      name: "OrPath API",
      version: "v1",
      description: "Scripture and spiritual-growth services for approved applications.",
      status: "foundation",
      links: {
        health: "/api/v1/health",
        openapi: "/openapi/orpath-api-v1.json",
        developerPortal: "/developers",
      },
      capabilities: {
        scriptureDelivery: "routes_implemented_disabled_pending_provider_licensing_and_entitlement",
        organizationAccess: "server_routes_implemented_database_setup_required",
        apiKeyManagement: "server_routes_implemented_database_setup_required",
        usageAnalytics: "request_events_recorded_sampled_admin_reporting_not_complete",
      },
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
