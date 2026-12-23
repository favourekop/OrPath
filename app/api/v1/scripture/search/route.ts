import { NextRequest, NextResponse } from "next/server";
import { getScriptureAccess, findProviderBible, recordUsage } from "@/lib/orpath-api/scripture-access";
export const dynamic="force-dynamic";
export async function GET(request:NextRequest){
 const started=Date.now();const q=request.nextUrl.searchParams;const translation=(q.get("translation")||"").trim().toUpperCase();const query=(q.get("q")||"").trim();const limit=Math.min(50,Math.max(1,Number(q.get("limit")||20)));
 if(!/^[A-Z0-9_-]{2,20}$/.test(translation)||query.length<2||query.length>160)return NextResponse.json({error:{message:"Provide a translation and a search query between 2 and 160 characters."}},{status:400});
 const access=await getScriptureAccess(request,translation);if("response" in access)return access.response;
 try{
  const bible=await findProviderBible(translation);
  const url=new URL(`https://rest.api.bible/v1/bibles/${encodeURIComponent(bible.id)}/search`);
  url.searchParams.set("query",query);url.searchParams.set("limit",String(limit));url.searchParams.set("sort","relevance");
  const upstream=await fetch(url,{headers:{"api-key":process.env.API_BIBLE_KEY!,Accept:"application/json"},cache:"no-store"});
  const payload=await upstream.json().catch(()=>({}));
  if(!upstream.ok){recordUsage(access.key,"scripture/search",upstream.status,started);return NextResponse.json({error:{message:"The Scripture provider could not complete this search."}},{status:upstream.status===404?404:502});}
  recordUsage(access.key,"scripture/search",200,started);
  return NextResponse.json({data:{translation,bible:{id:bible.id,name:bible.name,abbreviation:bible.abbreviation},results:payload.data}},{headers:{"Cache-Control":"private, max-age=60"}});
 }catch(e){recordUsage(access.key,"scripture/search",502,started);return NextResponse.json({error:{message:e instanceof Error?e.message:"Scripture search failed."}},{status:502});}
}
