"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ArrowRight, BookOpen, Check, ChevronRight, ChevronLeft, Clock3, Sparkles, X, Volume2 } from "lucide-react";

type QuizQuestion = { type: "multiple" | "blank" | "truefalse" | "order"; prompt: string; reference: string; options: string[]; answer: string; explanation: string };
const questions: QuizQuestion[] = [
 {type:"blank",prompt:"Thy word is a lamp unto my feet, and a light unto my ____.",reference:"Psalm 119:105 · KJV",options:["path","heart","house","way"],answer:"path",explanation:"God’s Word gives direction for the next faithful step."},
 {type:"multiple",prompt:"Who built the ark?",reference:"Genesis 6:13–22",options:["Abraham","Noah","Moses","David"],answer:"Noah",explanation:"Noah obeyed God and built the ark as instructed."},
 {type:"truefalse",prompt:"Jesus wept.",reference:"John 11:35",options:["True","False"],answer:"True",explanation:"The shortest verse reminds us of Jesus’ compassion."},
 {type:"multiple",prompt:"Which fruit of the Spirit is listed in Galatians?",reference:"Galatians 5:22–23",options:["Wisdom","Faithfulness","Wealth","Fame"],answer:"Faithfulness",explanation:"Faithfulness is among the fruit of the Spirit."},
 {type:"blank",prompt:"Be still, and know that I am ____.",reference:"Psalm 46:10 · KJV",options:["God","good","near","able"],answer:"God",explanation:"This verse calls us to be still before God."},
 {type:"multiple",prompt:"Where was Jesus born?",reference:"Matthew 2:1",options:["Nazareth","Jerusalem","Bethlehem","Capernaum"],answer:"Bethlehem",explanation:"Jesus was born in Bethlehem of Judea."},
 {type:"truefalse",prompt:"Proverbs is found in the New Testament.",reference:"Bible book placement",options:["True","False"],answer:"False",explanation:"Proverbs is a book of the Old Testament."},
 {type:"multiple",prompt:"Who was swallowed by a great fish?",reference:"Jonah 1:17",options:["Elijah","Jonah","Peter","Job"],answer:"Jonah",explanation:"Jonah spent three days and nights inside the great fish."},
 {type:"blank",prompt:"I can do all things through Christ which ____ me.",reference:"Philippians 4:13 · KJV",options:["strengtheneth","teaches","guides","keeps"],answer:"strengtheneth",explanation:"Paul points to Christ as the source of strength."},
 {type:"multiple",prompt:"Which Gospel begins with “In the beginning was the Word”?",reference:"John 1:1",options:["Matthew","Mark","Luke","John"],answer:"John",explanation:"John opens by declaring the Word’s eternal existence."}
];
const bookNames: Record<string,string> = {PSA:"Psalms",PRO:"Proverbs",JHN:"John",GEN:"Genesis",MAT:"Matthew",ROM:"Romans",ISA:"Isaiah",LUK:"Luke","1CO":"1 Corinthians",EPH:"Ephesians",HEB:"Hebrews",JAS:"James"};
type Popup = {id:string;title:string;body:string;scripture_reference:string|null;payload?:Record<string,unknown>|null};
export default function DailyExperience() {
 const pathname=usePathname();
 const [history,setHistory]=useState<Array<{book:string;chapter:number;count:number;latest:string}>>([]);
 const [quizOpen,setQuizOpen]=useState(false),[questionIndex,setQuestionIndex]=useState(0),[answers,setAnswers]=useState<string[]>([]),[finished,setFinished]=useState(false),[dailyPopup,setDailyPopup]=useState<Popup|null>(null),[popupOpen,setPopupOpen]=useState(false),[adminPopups,setAdminPopups]=useState<Popup[]>([]),[popupIndex,setPopupIndex]=useState(0);
 const [busy,setBusy]=useState(false),[quizSaved,setQuizSaved]=useState<{score:number;total_questions:number}|null>(null),[quizSaveError,setQuizSaveError]=useState("");
 const today=new Date().toISOString().slice(0,10);
 useEffect(()=>{
  if(pathname!=="/")return;
  const seen=window.localStorage.getItem("orpath-daily-experience-"+today);
  if(!seen)window.localStorage.setItem("orpath-daily-experience-"+today,"1");
  fetch("/api/content?type=popup",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(d=>{
   const rows=(d?.items||[]) as Popup[];
   setAdminPopups(rows);
   const active=rows.find(x=>x.payload?.popup_enabled!==false);
   if(active&&!window.localStorage.getItem("orpath-popup-"+active.id)){setDailyPopup(active);setPopupOpen(true);setQuizOpen(false);}else if(!seen){setQuizOpen(true);}
  }).catch(()=>{if(!seen)setQuizOpen(true);});
  (async()=>{
   const supabase=createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return;
   const savedResponse=await fetch("/api/quiz-results?date="+today,{cache:"no-store"}).catch(()=>null);if(savedResponse?.ok){const savedData=await savedResponse.json();const attempt=savedData?.attempts?.[0];if(attempt)setQuizSaved({score:attempt.score,total_questions:attempt.total_questions});}
   const {data}=await supabase.from("reading_progress").select("book_id,chapter_id,completed_at").eq("user_id",user.id).order("completed_at",{ascending:false}).limit(300);
   const grouped=new Map<string,{book:string;chapter:number;count:number;latest:string}>();
   for(const row of data||[]){
    if(!row.book_id||["daily-checkin","orpath-plan","orpath-checkin"].includes(row.book_id))continue;
    const book=bookNames[row.book_id]||row.book_id;const chapter=Number(String(row.chapter_id||"").split(".").pop());
    if(!Number.isFinite(chapter)||chapter<1)continue;
    const key=book+"-"+chapter;const old=grouped.get(key);
    grouped.set(key,{book,chapter,count:(old?.count||0)+1,latest:old?.latest||row.completed_at});
   }
   setHistory([...grouped.values()].sort((a,b)=>b.count-a.count||new Date(b.latest).getTime()-new Date(a.latest).getTime()).slice(0,3));
  })();
 },[pathname,today]);
 const quizScore=useMemo(()=>answers.reduce((sum,a,i)=>sum+(a===questions[i]?.answer?1:0),0),[answers]);
 const current=questions[questionIndex];
 function answer(value:string){if(answers[questionIndex]!==undefined)return;setAnswers(prev=>{const next=[...prev];next[questionIndex]=value;return next;});}
 async function finishQuiz(){
  setFinished(true);setBusy(true);setQuizSaveError("");
  try{const response=await fetch("/api/quiz-results",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({quiz_date:today,score:quizScore,total_questions:questions.length,answers})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Could not save your result.");setQuizSaved({score:data.attempt.score,total_questions:data.attempt.total_questions});window.localStorage.setItem("orpath-quiz-result-"+today,JSON.stringify({score:quizScore,total:questions.length,answers,completedAt:new Date().toISOString()}));}
  catch(error){setQuizSaveError(error instanceof Error?error.message:"Could not save your result.");}
  finally{setBusy(false);}
 }
 if(pathname!=="/")return null;
 return <div style={{display:"grid",gap:18,marginTop:22}}>
  <section className="continue-panel"><div className="panel-heading"><div><span className="section-kicker">YOUR READING RHYTHM</span><h2>Continue exploring</h2></div><BookOpen size={20}/></div>
   {history.length?history.map(item=><a key={item.book+"-"+item.chapter} className="book-row" href={"/bible?book="+encodeURIComponent(item.book)+"&chapter="+item.chapter} style={{textDecoration:"none"}}><span className="book-thumb psalms">{item.book.slice(0,2)}</span><span><strong>{item.book} {item.chapter}</strong><small>{item.count>1?"Visited "+item.count+" times":"Recently completed"} · Pick up your journey</small></span><ArrowRight size={16}/></a>):<div style={{padding:"18px 0",display:"grid",gap:10}}><p style={{fontSize:13,color:"var(--subtext)"}}>Your reading history will shape this space. Start with a chapter below.</p>{[["John",1],["Psalms",23],["Proverbs",3]].map(([book,chapter])=><a className="book-row" href={"/bible?book="+book+"&chapter="+chapter} key={book} style={{textDecoration:"none"}}><span className="book-thumb john">{String(book).slice(0,2)}</span><span><strong>{book} {chapter}</strong><small>A thoughtful place to begin</small></span><ArrowRight size={16}/></a>)}</div>}
  </section>
  <section className="continue-panel" style={{background:"var(--panel)"}}><div className="panel-heading"><div><span className="section-kicker">DAILY SCRIPTURE CHALLENGE</span><h2>Test what you’ve learned</h2></div><Sparkles size={20}/></div><p style={{fontSize:13,color:"var(--subtext)",lineHeight:1.7}}>Ten questions across Scripture. Complete fill-in-the-blank, multiple-choice and true-or-false challenges, then review your answers.</p><div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}><span className="card-overline">10 QUESTIONS · DAILY PRACTICE</span><button className="solid-button" onClick={()=>{setQuestionIndex(0);setAnswers([]);setFinished(false);setQuizOpen(true);}}>Start today’s quiz <ArrowRight size={15}/></button></div></section>
  {popupOpen&&dailyPopup&&<div className="modal-backdrop" onClick={()=>{setPopupOpen(false);setQuizOpen(true);window.localStorage.setItem("orpath-popup-"+dailyPopup.id,"1");}}><section className="prayer-modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="section-kicker">{String(dailyPopup.payload?.popup_kind||"announcement").replaceAll("_"," ").toUpperCase()} · ORPATH</span><h2>{dailyPopup.title}</h2></div><button className="icon-button" aria-label="Close popup" onClick={()=>{setPopupOpen(false);setQuizOpen(true);window.localStorage.setItem("orpath-popup-"+dailyPopup.id,"1");}}><X size={18}/></button></div><p style={{fontSize:14,lineHeight:1.8,whiteSpace:"pre-wrap"}}>{dailyPopup.body}</p>{dailyPopup.scripture_reference&&<p className="modal-quote">{dailyPopup.scripture_reference}</p>}{dailyPopup.payload?.popup_kind==="jingle"&&typeof dailyPopup.payload?.media_url==="string"&&<audio controls preload="none" src={dailyPopup.payload.media_url} style={{width:"100%",margin:"8px 0"}}/>}<div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,marginTop:18}}>{adminPopups.length>1?<><button className="outline-button" disabled={popupIndex===0} aria-label="Previous popup" onClick={()=>{const next=popupIndex-1;setPopupIndex(next);setDailyPopup(adminPopups[next]);}}><ChevronLeft size={16}/> Previous</button><span style={{fontSize:10,color:"var(--subtext)",fontVariantNumeric:"tabular-nums"}}>{popupIndex+1} / {adminPopups.length}</span><button className="outline-button" disabled={popupIndex===adminPopups.length-1} aria-label="Next popup" onClick={()=>{const next=popupIndex+1;setPopupIndex(next);setDailyPopup(adminPopups[next]);}}>Next <ChevronRight size={16}/></button></>:<span/>}<button className="solid-button" onClick={()=>{window.localStorage.setItem("orpath-popup-"+dailyPopup.id,"1");const next=adminPopups.findIndex(x=>x.id===dailyPopup.id)+1;if(next>0&&next<adminPopups.length){setPopupIndex(next);setDailyPopup(adminPopups[next]);}else{setPopupOpen(false);setQuizOpen(true);}}}>Continue <ArrowRight size={15}/></button></div></section></div>}
  {quizOpen&&<div className="modal-backdrop" onClick={()=>setQuizOpen(false)}><section className="prayer-modal" style={{maxWidth:560,maxHeight:"88vh",overflowY:"auto"}} onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="section-kicker">ORPATH DAILY QUIZ · {questionIndex+1} OF {questions.length}</span><h2>{finished?"Your Scripture score": "Grow in the Word"}</h2></div><button className="icon-button" onClick={()=>setQuizOpen(false)}><X size={18}/></button></div>{finished?<><div style={{textAlign:"center",padding:"22px 0"}}>{quizSaved&&<p style={{fontSize:11,color:"#4b8b60"}}>Result saved to your OrPath account</p>}{quizSaveError&&<p role="alert" style={{fontSize:11,color:"#b36a54"}}>{quizSaveError}</p>}<strong style={{fontFamily:"Georgia,serif",fontSize:42}}>{quizScore}/{questions.length}</strong><p style={{color:"var(--subtext)"}}>{quizScore>=8?"Excellent work. Keep growing in the Word.":quizScore>=5?"Good progress. Revisit the passages and try again.":"A fresh opportunity to learn. Read the references and try again."}</p></div>{questions.map((q,i)=><div key={q.reference} style={{borderTop:"1px solid var(--border)",padding:"12px 0",fontSize:12}}><strong>{i+1}. {q.prompt}</strong><p style={{margin:"6px 0",color:answers[i]===q.answer?"#4b8b60":"#b36a54"}}>Your answer: {answers[i]||"Not answered"} · Correct: {q.answer}</p><p style={{color:"var(--subtext)"}}>{q.explanation} ({q.reference})</p></div>)}<button className="solid-button full-button" onClick={()=>{setQuestionIndex(0);setAnswers([]);setFinished(false);}}>Try again</button></>:<><div style={{height:5,background:"var(--border)",borderRadius:8,margin:"8px 0 18px"}}><div style={{height:"100%",width:((questionIndex+1)/questions.length*100)+"%",background:"#5d8064",borderRadius:8}}/></div><span className="section-kicker">{current.type==="blank"?"FILL IN THE BLANK":current.type==="truefalse"?"TRUE OR FALSE":"SCRIPTURE KNOWLEDGE"}</span><h3 style={{fontFamily:"Georgia,serif",fontSize:22,lineHeight:1.45,margin:"12px 0"}}>{current.prompt}</h3><p style={{fontSize:11,color:"var(--subtext)"}}>{current.reference}</p><div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:9,marginTop:18}}>{current.options.map(option=><button key={option} className={answers[questionIndex]===option?"solid-button":"outline-button"} style={{justifyContent:"center",minHeight:46}} onClick={()=>answer(option)}>{option}</button>)}</div>{answers[questionIndex]&&<div style={{marginTop:14,padding:12,borderRadius:10,background:"var(--surface,rgba(90,120,90,.08))"}}><strong style={{fontSize:12,color:answers[questionIndex]===current.answer?"#4b8b60":"#b36a54"}}>{answers[questionIndex]===current.answer?"Correct":"Not quite — the answer is "+current.answer}</strong><p style={{fontSize:12,color:"var(--subtext)",marginTop:5}}>{current.explanation}</p><button className="solid-button" style={{marginTop:10}} onClick={()=>{if(questionIndex===questions.length-1)void finishQuiz();else setQuestionIndex(i=>i+1);}}>{questionIndex===questions.length-1?"See my score":"Next question"} <ChevronRight size={15}/></button></div>}</>}</section></div>}
 </div>;
}
