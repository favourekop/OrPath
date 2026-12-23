import { NextResponse } from "next/server";
import { isApiDatabaseConfigured } from "@/lib/orpath-api/supabase-admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const databaseConfigured = isApiDatabaseConfigured();
  return NextResponse.json(
    {
      service: "OrPath API",
      version: "v1",
      status: "ok",
      timestamp: new Date().toISOString(),
      checks: {
        apiProcess: "ok",
        scriptureProvider: "not_checked",
        database: databaseConfigured ? "configured_not_checked" : "not_configured",
        organizationAuthentication: databaseConfigured ? "configured_not_checked" : "not_configured",
      },
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
