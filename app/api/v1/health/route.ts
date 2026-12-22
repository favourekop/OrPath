import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    {
      service: "OrPath API",
      version: "v1",
      status: "ok",
      timestamp: new Date().toISOString(),
      checks: {
        apiProcess: "ok",
        scriptureProvider: "not_checked",
        database: "not_configured",
        organizationAuthentication: "not_configured",
      },
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
