import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, isApiDatabaseConfigured, isOrPathSuperAdmin, supabaseAdmin } from "@/lib/orpath-api/supabase-admin";
export const dynamic = "force-dynamic";
export async function PATCH(request:NextRequest,context:{params:Promise<{resource:string;id:string}>}){
 const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 if(!token)return NextResponse.json({error:{message:"Super Admin session required."}},{status:401});
 const user=await getAuthenticatedUser(token);
 if(!user||!isOrPathSuperAdmin(user))return NextResponse.json({error:{message:"OrPath Super Admin access is required."}},{status:403});
 if(!isApiDatabaseConfigured())return NextResponse.json({error:{message:"Database is not configured."}},{status:503});
 const {resource,id}=await context.params;
 const table=resource==="applications"?"api_applications":resource==="organizations"?"api_organizations":null;
 if(!table)return NextResponse.json({error:{message:"Unsupported resource."}},{status:404});
 const body=await request.json().catch(()=>null);
 const permitted=resource==="applications"?["pending","active","suspended","archived"]:["pending","active","suspended","closed"];
 if(!permitted.includes(body?.status))return NextResponse.json({error:{message:"Invalid status."}},{status:400});
 try{
  if(resource==="applications"&&body.status==="active"){
   const apps=await supabaseAdmin<{id:string;organization_id:string}[]>(`api_applications?id=eq.${encodeURIComponent(id)}&select=id,organization_id&limit=1`);
   if(!apps[0])return NextResponse.json({error:{message:"Application not found."}},{status:404});
   const organizations=await supabaseAdmin<{status:string}[]>(`api_organizations?id=eq.${encodeURIComponent(apps[0].organization_id)}&select=status&limit=1`);
   if(organizations[0]?.status!=="active")return NextResponse.json({error:{message:"Activate the partner organisation before approving its application."}},{status:409});
  }
  const rows=await supabaseAdmin<{id:string;status:string}[]>(`${table}?id=eq.${encodeURIComponent(id)}&select=id,status`,{method:"PATCH",headers:{Prefer:"return=representation"},body:JSON.stringify({status:body.status})});
  if(!rows[0])return NextResponse.json({error:{message:"Record not found."}},{status:404});
  await supabaseAdmin("api_audit_logs",{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify([{actor_user_id:user.id,action:`${resource}.status_changed`,resource_type:resource,resource_id:id,metadata:{status:body.status}}])}).catch(()=>undefined);
  return NextResponse.json({data:rows[0]},{headers:{"Cache-Control":"no-store"}});
 }catch{return NextResponse.json({error:{message:"Unable to update this record."}},{status:503});}
}
