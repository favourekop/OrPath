import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { authenticateOrPathApiKey, type ApiKeyContext } from "@/lib/orpath-api/authenticate";
import { supabaseAdmin } from "@/lib/orpath-api/supabase-admin";
const BASE="https://rest.api.bible/v1";
export type TranslationAccess={translation_code:string;access_tier:string};
type ProviderBible={id:string;name:string;abbreviation?:string};
export async function getScriptureAccess(request:NextRequest,translationCode:string){
 if(process.env.ORPATH_PARTNER_SCRIPTURE_ENABLED!=="true")return {response:NextResponse.json({error:{message:"Partner Scripture delivery is not enabled. OrPath is completing provider licensing review."}},{status:503,headers:{"Cache-Control":"no-store"}})} as const;
 const key=await authenticateOrPathApiKey(request.headers.get("authorization"),"scripture:read");
 if(!key)return {response:NextResponse.json({error:{message:"A valid API key with scripture:read scope is required."}},{status:401,headers:{"WWW-Authenticate":"Bearer","Cache-Control":"no-store"}})} as const;
 const rows=await supabaseAdmin<TranslationAccess[]>(`api_translation_entitlements?application_id=eq.${encodeURIComponent(key.applicationId)}&translation_code=eq.${encodeURIComponent(translationCode.toUpperCase())}&status=eq.active&select=translation_code,access_tier&limit=1`);
 if(!rows[0])return {response:NextResponse.json({error:{message:"This translation is not included in the application's active OrPath entitlement."}},{status:403,headers:{"Cache-Control":"no-store"}})} as const;
 if(!process.env.API_BIBLE_KEY)return {response:NextResponse.json({error:{message:"The Scripture provider is not configured."}},{status:503})} as const;
 return {key,translation:rows[0]} as const;
}
export async function findProviderBible(translationCode:string){
 const response=await fetch(BASE+"/bibles?language=eng&include-full-details=true",{headers:{"api-key":process.env.API_BIBLE_KEY!,Accept:"application/json"},next:{revalidate:3600}});
 if(!response.ok)throw new Error("Scripture provider catalogue request failed.");
 const body=await response.json() as {data?:ProviderBible[]};
 const items=Array.isArray(body.data)?body.data:[];
 const code=translationCode.toUpperCase();
 const bible=items.find((item)=> (item.abbreviation||"").toUpperCase()===code);
 if(!bible)throw new Error("The entitled translation is not currently available from the configured provider.");
 return bible;
}
export async function recordUsage(key:ApiKeyContext,route:string,statusCode:number,started:number){
 void supabaseAdmin("api_usage_events",{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify([{api_key_id:key.keyId,application_id:key.applicationId,organization_id:key.organizationId,route,method:"GET",status_code:statusCode,duration_ms:Math.max(0,Date.now()-started)}])}).catch(()=>undefined);
}
