import { NextRequest, NextResponse } from "next/server";
import { authenticateOrPathApiKey } from "@/lib/orpath-api/authenticate";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const access = await authenticateOrPathApiKey(request.headers.get("authorization"), "scripture:read");
    if (!access) {
      return NextResponse.json(
        { error: { message: "A valid API key with the scripture:read scope is required." } },
        { status: 401, headers: { "Cache-Control": "no-store", "WWW-Authenticate": "Bearer" } }
      );
    }

    return NextResponse.json({
      data: {
        service: "OrPath API",
        version: "v1",
        authentication: "verified",
        applicationId: access.applicationId,
        scopes: access.scopes,
        message: "Partner credentials are valid. Scripture delivery remains separately gated by provider licensing.",
      },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json(
      { error: { message: "Partner authentication is temporarily unavailable." } },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
