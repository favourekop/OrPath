import { NextRequest, NextResponse } from "next/server";
import { authenticateOrPathApiKey } from "@/lib/orpath-api/authenticate";
import { supabaseAdmin } from "@/lib/orpath-api/supabase-admin";
export const dynamic="force-dynamic";
type TranslationEntitlement={translation_code:string;access_tier:string};
export async function GET(request:NextRequest){
 if(process.env.ORPATH_PARTNER_SCRIPTURE_ENABLED!=="true")return NextResponse.json({error:{message:"Partner Scripture delivery is not enabled pending provider licensing review."}},{status:503});
 const key=await authenticateOrPathApiKey(request.headers.get("authorization"),"scripture:read");
 if(!key)return NextResponse.json({error:{message:"A valid API key with scripture:read scope is required."}},{status:401,headers:{"WWW-Authenticate":"Bearer"}});
 try{
  const rows=await supabaseAdmin<TranslationEntitlement[]>(`api_translation_entitlements?application_id=eq.${encodeURIComponent(key.applicationId)}&status=eq.active&select=translation_code,access_tier&order=translation_code`);
  return NextResponse.json({data:rows},{headers:{"Cache-Control":"private, max-age=60"}});
 }catch{return NextResponse.json({error:{message:"Unable to retrieve translation entitlements."}},{status:503});}
}
