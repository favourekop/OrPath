import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, isApiDatabaseConfigured, isOrPathSuperAdmin, supabaseAdmin } from "@/lib/orpath-api/supabase-admin";
export const dynamic = "force-dynamic";
type ApplicationRow={id:string;organization_id:string;status:string};
type OrganizationRow={status:string};
type TranslationRow={id:string;translation_code:string};
const fail=(message:string,status:number)=>NextResponse.json({error:{message}},{status,headers:{"Cache-Control":"no-store"}});
export async function PATCH(request:NextRequest,context:{params:Promise<{applicationId:string}>}){
 const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 if(!token)return fail("OrPath Super Admin session required.",401);
 const user=await getAuthenticatedUser(token);
 if(!user||!isOrPathSuperAdmin(user))return fail("OrPath Super Admin access is required.",403);
 if(!isApiDatabaseConfigured())return fail("Database is not configured.",503);
 const {applicationId}=await context.params;
 const body=await request.json().catch(()=>null);
 const planCode=body?.plan_code==="premium"?"premium":"base";
 const subscriptionStatus=["pending","active","suspended","cancelled","expired"].includes(body?.subscription_status)?body.subscription_status:"pending";
 const entitlementStatus=subscriptionStatus==="active"?"active":subscriptionStatus==="pending"?"pending":"revoked";
 const translationCodes=Array.isArray(body?.translation_codes)?body.translation_codes.filter((x:unknown)=>typeof x==="string"&&/^[A-Z0-9_-]{2,20}$/.test(x)): [];
 const featureCodes=Array.isArray(body?.feature_codes)?body.feature_codes.filter((x:unknown)=>typeof x==="string"&&/^[a-z0-9:_-]{2,60}$/.test(x)): [];
 if(planCode==="base"&&translationCodes.length>1)return fail("Base access can include only one Bible translation.",400);
 if(planCode==="base"&&subscriptionStatus==="active"&&translationCodes.length!==1)return fail("An active base subscription must have exactly one assigned Bible translation.",400);
 if(planCode==="base"&&featureCodes.length>0)return fail("Premium API features require the premium plan.",400);
 try{
  const apps=await supabaseAdmin<ApplicationRow[]>(`api_applications?id=eq.${encodeURIComponent(applicationId)}&select=id,organization_id,status&limit=1`);
  if(!apps[0])return fail("Application not found.",404);
  const orgs=await supabaseAdmin<OrganizationRow[]>(`api_organizations?id=eq.${encodeURIComponent(apps[0].organization_id)}&select=status&limit=1`);
  if(subscriptionStatus==="active"&&(apps[0].status!=="active"||orgs[0]?.status!=="active"))return fail("Activate the organisation and application before activating its subscription.",409);
  await supabaseAdmin("api_subscriptions?on_conflict=application_id",{
   method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},
   body:JSON.stringify([{application_id:applicationId,plan_code:planCode,status:subscriptionStatus,approved_by:user.id,current_period_start:body?.current_period_start||null,current_period_end:body?.current_period_end||null}])
  });
  const existingTranslations=await supabaseAdmin<TranslationRow[]>(`api_translation_entitlements?application_id=eq.${encodeURIComponent(applicationId)}&select=id,translation_code`);
  if(existingTranslations.length)await supabaseAdmin(`api_translation_entitlements?application_id=eq.${encodeURIComponent(applicationId)}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({status:"revoked"})});
  if(translationCodes.length)await supabaseAdmin("api_translation_entitlements?on_conflict=application_id,translation_code",{
   method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},
   body:JSON.stringify(translationCodes.map((code:string)=>({application_id:applicationId,translation_code:code,access_tier:planCode,status:entitlementStatus,granted_by:user.id,granted_at:entitlementStatus==="active"?new Date().toISOString():null})))
  });
  await supabaseAdmin(`api_feature_entitlements?application_id=eq.${encodeURIComponent(applicationId)}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({status:"revoked"})});
  if(featureCodes.length)await supabaseAdmin("api_feature_entitlements?on_conflict=application_id,feature_code",{
   method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},
   body:JSON.stringify(featureCodes.map((code:string)=>({application_id:applicationId,feature_code:code,status:entitlementStatus,granted_by:user.id,granted_at:entitlementStatus==="active"?new Date().toISOString():null})))
  });
  await supabaseAdmin("api_audit_logs",{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify([{organization_id:apps[0].organization_id,actor_user_id:user.id,action:"application.entitlements_updated",resource_type:"application",resource_id:applicationId,metadata:{plan_code:planCode,subscription_status:subscriptionStatus,translation_codes:translationCodes,feature_codes:featureCodes}}])}).catch(()=>undefined);
  return NextResponse.json({data:{application_id:applicationId,plan_code:planCode,subscription_status:subscriptionStatus,translation_codes:translationCodes,feature_codes:featureCodes}},{headers:{"Cache-Control":"no-store"}});
 }catch{return fail("Unable to update application entitlements. Confirm the entitlement migration is applied.",503);}
}
