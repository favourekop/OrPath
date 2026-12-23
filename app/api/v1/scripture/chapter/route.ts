import { NextRequest, NextResponse } from "next/server";
import { getScriptureAccess, findProviderBible, recordUsage } from "@/lib/orpath-api/scripture-access";
export const dynamic="force-dynamic";
export async function GET(request:NextRequest){
 const started=Date.now();const q=request.nextUrl.searchParams;const translation=(q.get("translation")||"").trim().toUpperCase();const chapterId=(q.get("chapterId")||"").trim();
 if(!/^[A-Z0-9_-]{2,20}$/.test(translation)||!/^[A-Z0-9-]+\.\d+$/.test(chapterId))return NextResponse.json({error:{message:"Provide a valid translation and chapterId such as GEN.1."}},{status:400});
 const access=await getScriptureAccess(request,translation);if("response" in access)return access.response;
 try{
  const bible=await findProviderBible(translation);
  const url=new URL(`https://rest.api.bible/v1/bibles/${encodeURIComponent(bible.id)}/chapters/${encodeURIComponent(chapterId)}`);
  url.searchParams.set("content-type","html");url.searchParams.set("include-verse-numbers","true");
  const upstream=await fetch(url,{headers:{"api-key":process.env.API_BIBLE_KEY!,Accept:"application/json"},cache:"no-store"});
  const payload=await upstream.json().catch(()=>({}));
  if(!upstream.ok){recordUsage(access.key,"scripture/chapter",upstream.status,started);return NextResponse.json({error:{message:"The Scripture provider could not return this chapter."}},{status:upstream.status===404?404:502});}
  recordUsage(access.key,"scripture/chapter",200,started);
  return NextResponse.json({data:{translation,bible:{id:bible.id,name:bible.name,abbreviation:bible.abbreviation},chapter:payload.data}},{headers:{"Cache-Control":"private, max-age=300"}});
 }catch(e){recordUsage(access.key,"scripture/chapter",502,started);return NextResponse.json({error:{message:e instanceof Error?e.message:"Scripture request failed."}},{status:502});}
}
