import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, isApiDatabaseConfigured, isOrPathSuperAdmin, supabaseAdmin } from "@/lib/orpath-api/supabase-admin";
export const dynamic = "force-dynamic";
type OrganizationRow={id:string;name:string;slug:string;organization_type:string;status:string;created_at:string};
type ApplicationRow={id:string;organization_id:string;name:string;integration_type:string;environment:string;status:string;website_url:string|null;created_at:string};
type ApiKeyRow={id:string;application_id:string;label:string;key_prefix:string;scopes:string[];status:string;last_used_at:string|null;created_at:string};
type UsageRow={id:number};
type SubscriptionRow={id:string;application_id:string;plan_code:string;status:string;current_period_start:string|null;current_period_end:string|null};
type TranslationRow={id:string;application_id:string;translation_code:string;access_tier:string;status:string};
type FeatureRow={id:string;application_id:string;feature_code:string;status:string};
type PlanRow={plan_code:string;name:string;included_translation_limit:number|null;premium_features_enabled:boolean;price_amount:number|null;currency:string|null;billing_interval:string|null;is_active:boolean};
const fail=(message:string,status:number)=>NextResponse.json({error:{message}},{status,headers:{"Cache-Control":"no-store"}});
async function adminUser(request:NextRequest){
 const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 if(!token)return null;
 const user=await getAuthenticatedUser(token);if(!user)return null;
 return isOrPathSuperAdmin(user)?user:null;
}
export async function GET(request:NextRequest){
 try{
  if(!isApiDatabaseConfigured())return fail("OrPath API database is not configured.",503);
  const user=await adminUser(request);if(!user)return fail("OrPath Super Admin access is required.",403);
  const [organizations,applications,keys,usage,subscriptions,translations,features,plans]=await Promise.all([
   supabaseAdmin<OrganizationRow[]>("api_organizations?select=id,name,slug,organization_type,status,created_at&order=created_at.desc&limit=100"),
   supabaseAdmin<ApplicationRow[]>("api_applications?select=id,organization_id,name,integration_type,environment,status,website_url,created_at&order=created_at.desc&limit=100"),
   supabaseAdmin<ApiKeyRow[]>("api_keys?select=id,application_id,label,key_prefix,scopes,status,last_used_at,created_at&order=created_at.desc&limit=100"),
   supabaseAdmin<UsageRow[]>("api_usage_events?select=id&limit=1000"),
   supabaseAdmin<SubscriptionRow[]>("api_subscriptions?select=id,application_id,plan_code,status,current_period_start,current_period_end&order=created_at.desc&limit=100"),
   supabaseAdmin<TranslationRow[]>("api_translation_entitlements?select=id,application_id,translation_code,access_tier,status&order=created_at.desc&limit=200"),
   supabaseAdmin<FeatureRow[]>("api_feature_entitlements?select=id,application_id,feature_code,status&order=created_at.desc&limit=200"),
   supabaseAdmin<PlanRow[]>("api_plan_catalog?select=plan_code,name,included_translation_limit,premium_features_enabled,price_amount,currency,billing_interval,is_active&order=plan_code")
  ]);
  return NextResponse.json({data:{organizations,applications,keys,usageSampleCount:usage.length,subscriptions,translations,features,plans,summary:{organizations:organizations.length,pendingOrganizations:organizations.filter(x=>x.status==="pending").length,applications:applications.length,pendingApplications:applications.filter(x=>x.status==="pending").length,activeKeys:keys.filter(x=>x.status==="active").length,activeSubscriptions:subscriptions.filter(x=>x.status==="active").length,requestsInSample:usage.length}}},{headers:{"Cache-Control":"no-store"}});
 }catch{return fail("Unable to load OrPath API administration data.",503);}
}
