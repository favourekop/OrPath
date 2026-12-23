import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, isApiDatabaseConfigured, supabaseAdmin } from "@/lib/orpath-api/supabase-admin";
export const dynamic = "force-dynamic";
const fail=(message:string,status:number)=>NextResponse.json({error:{message}},{status,headers:{"Cache-Control":"no-store"}});
async function adminUser(request:NextRequest){
 const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 if(!token)return null;
 const user=await getAuthenticatedUser(token);if(!user)return null;
 const allowed=(process.env.ORPATH_SUPER_ADMIN_USER_IDS||"").split(",").map(v=>v.trim()).filter(Boolean);
 return allowed.includes(user.id)?user:null;
}
export async function GET(request:NextRequest){
 try{
  if(!isApiDatabaseConfigured())return fail("OrPath API database is not configured.",503);
  const user=await adminUser(request);if(!user)return fail("OrPath Super Admin access is required.",403);
  const [organizations,applications,keys,usage]=await Promise.all([
   supabaseAdmin<any[]>("api_organizations?select=id,name,slug,organization_type,status,created_at&order=created_at.desc&limit=100"),
   supabaseAdmin<any[]>("api_applications?select=id,organization_id,name,environment,status,website_url,created_at&order=created_at.desc&limit=100"),
   supabaseAdmin<any[]>("api_keys?select=id,application_id,label,key_prefix,scopes,status,last_used_at,created_at&order=created_at.desc&limit=100"),
   supabaseAdmin<any[]>("api_usage_events?select=id&limit=1000")
  ]);
  return NextResponse.json({data:{organizations,applications,keys,usageSampleCount:usage.length,summary:{organizations:organizations.length,pendingOrganizations:organizations.filter(x=>x.status==="pending").length,applications:applications.length,pendingApplications:applications.filter(x=>x.status==="pending").length,activeKeys:keys.filter(x=>x.status==="active").length,requestsInSample:usage.length}}},{headers:{"Cache-Control":"no-store"}});
 }catch{return fail("Unable to load OrPath API administration data.",503);}
}
