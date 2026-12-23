import { NextRequest, NextResponse } from "next/server";
export const dynamic = "force-dynamic";
export async function POST(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return NextResponse.json({error:{message:"Developer sign-in is not configured yet."}},{status:503});
  const body = await request.json().catch(()=>null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!email || !password) return NextResponse.json({error:{message:"Email and password are required."}},{status:400});
  const response = await fetch(`${url.replace(/\/$/,"")}/auth/v1/token?grant_type=password`,{
    method:"POST",headers:{apikey:anon,"Content-Type":"application/json"},body:JSON.stringify({email,password}),cache:"no-store"
  });
  if (!response.ok) return NextResponse.json({error:{message:"Email or password is incorrect, or the account could not sign in."}},{status:401});
  const data = await response.json();
  return NextResponse.json({data:{access_token:data.access_token,expires_in:data.expires_in,user:{id:data.user?.id,email:data.user?.email}}},{headers:{"Cache-Control":"no-store"}});
}
