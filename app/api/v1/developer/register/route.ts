import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const genericResponse = () => NextResponse.json(
  { data: { message: "If your registration can be completed, a verification email will be sent. Follow the link before signing in." } },
  { status: 202, headers: { "Cache-Control": "no-store" } }
);

export async function POST(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return NextResponse.json({ error: { message: "Developer registration is not configured yet." } }, { status: 503 });

  const body = await request.json().catch(() => null);
  const fullName = typeof body?.full_name === "string" ? body.full_name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (fullName.length < 2 || fullName.length > 80) {
    return NextResponse.json({ error: { message: "Enter a name between 2 and 80 characters." } }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return NextResponse.json({ error: { message: "Enter a valid email address." } }, { status: 400 });
  }
  if (password.length < 12 || password.length > 128) {
    return NextResponse.json({ error: { message: "Use a password between 12 and 128 characters." } }, { status: 400 });
  }

  try {
    const response = await fetch(`${url.replace(/\/$/, "")}/auth/v1/signup`, {
      method: "POST",
      headers: { apikey: anon, "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, data: { full_name: fullName, account_purpose: "orpath_api_partner" } }),
      cache: "no-store",
    });
    if (!response.ok) {
      // Do not reveal whether an email is already registered.
      await response.text().catch(() => "");
    }
    return genericResponse();
  } catch {
    return NextResponse.json({ error: { message: "Registration is temporarily unavailable. Please try again later." } }, { status: 503 });
  }
}
