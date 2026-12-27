import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, isApiDatabaseConfigured, isOrPathSuperAdmin, supabaseAdmin } from "@/lib/orpath-api/supabase-admin";
export const dynamic="force-dynamic";
type ApiKeyRow={id:string;application_id:string;status:string};
type ApplicationOwnerRow={organization_id:string};
export async function POST(request:NextRequest,context:{params:Promise<{keyId:string}>}){
 const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 if(!token)return NextResponse.json({error:{message:"Super Admin session required."}},{status:401});
 const user=await getAuthenticatedUser(token);
 if(!user||!isOrPathSuperAdmin(user))return NextResponse.json({error:{message:"OrPath Super Admin access is required."}},{status:403});
 if(!isApiDatabaseConfigured())return NextResponse.json({error:{message:"Database is not configured."}},{status:503});
 const {keyId}=await context.params;
 try{
  const keys=await supabaseAdmin<ApiKeyRow[]>(`api_keys?id=eq.${encodeURIComponent(keyId)}&select=id,application_id,status&limit=1`);
  if(!keys[0])return NextResponse.json({error:{message:"API key not found."}},{status:404});
  await supabaseAdmin(`api_keys?id=eq.${encodeURIComponent(keyId)}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({status:"revoked",revoked_at:new Date().toISOString()})});
  const apps=await supabaseAdmin<ApplicationOwnerRow[]>(`api_applications?id=eq.${encodeURIComponent(keys[0].application_id)}&select=organization_id&limit=1`);
  await supabaseAdmin("api_audit_logs",{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify([{organization_id:apps[0]?.organization_id||null,actor_user_id:user.id,action:"api_key.revoked_by_super_admin",resource_type:"api_key",resource_id:keyId}])}).catch(()=>undefined);
  return NextResponse.json({data:{id:keyId,status:"revoked"}},{headers:{"Cache-Control":"no-store"}});
 }catch{return NextResponse.json({error:{message:"Unable to revoke this API key."}},{status:503});}
}
