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
 {type:"multiple",prompt:"Which Gospel begins with “In the beginning was the Word”?",reference:"John 1:1",options:["Matthew","Mark","Luke","John"],answer:"John",explanation:"John opens by declaring the Word’s eternal existence."},

 {type:"multiple",prompt:"Who interpreted Pharaoh’s dreams in Egypt?",reference:"Genesis 41:14–16",options:["Joseph","Daniel","Moses","Aaron"],answer:"Joseph",explanation:"God gave Joseph wisdom to interpret Pharaoh’s dreams."},
 {type:"multiple",prompt:"Who led the Israelites out of Egypt?",reference:"Exodus 3:10",options:["Joshua","Moses","Samuel","Caleb"],answer:"Moses",explanation:"God called Moses to lead His people out of slavery."},
 {type:"blank",prompt:"The Lord is my shepherd; I shall not ____.",reference:"Psalm 23:1 · KJV",options:["want","fear","fall","wander"],answer:"want",explanation:"David describes the Lord as the Shepherd who provides."},
 {type:"multiple",prompt:"Which woman became queen and helped save her people?",reference:"Esther 4:14–16",options:["Ruth","Esther","Deborah","Miriam"],answer:"Esther",explanation:"Esther courageously approached the king on behalf of her people."},
 {type:"truefalse",prompt:"David defeated Goliath with a sling and a stone.",reference:"1 Samuel 17:49–50",options:["True","False"],answer:"True",explanation:"David trusted God and struck Goliath with a stone from his sling."},
 {type:"multiple",prompt:"Who was the mother of Samuel?",reference:"1 Samuel 1:20",options:["Hannah","Elizabeth","Sarah","Rachel"],answer:"Hannah",explanation:"Hannah prayed for a son and dedicated Samuel to the Lord."},
 {type:"blank",prompt:"Trust in the Lord with all thine ____.",reference:"Proverbs 3:5 · KJV",options:["heart","strength","mind","soul"],answer:"heart",explanation:"Proverbs calls us to trust God wholeheartedly."},
 {type:"multiple",prompt:"Which disciple walked on water toward Jesus?",reference:"Matthew 14:28–29",options:["John","Peter","Thomas","Andrew"],answer:"Peter",explanation:"Peter stepped out of the boat when Jesus called him."},
 {type:"multiple",prompt:"Where did Jesus turn water into wine?",reference:"John 2:1–11",options:["Cana","Bethany","Jericho","Nazareth"],answer:"Cana",explanation:"Jesus performed His first recorded sign at a wedding in Cana."},
 {type:"truefalse",prompt:"Paul wrote the letter to the Romans.",reference:"Romans 1:1",options:["True","False"],answer:"True",explanation:"Romans begins by identifying Paul as its writer."},
 {type:"multiple",prompt:"Who was thrown into the lions’ den?",reference:"Daniel 6:16",options:["Daniel","Elisha","Jeremiah","Nehemiah"],answer:"Daniel",explanation:"Daniel remained faithful to God, and God shut the lions’ mouths."},
 {type:"blank",prompt:"For God so loved the ____, that he gave his only begotten Son.",reference:"John 3:16 · KJV",options:["world","church","nation","people"],answer:"world",explanation:"John 3:16 reveals the depth of God’s love for the world."},
 {type:"multiple",prompt:"How many days did God take to create the heavens and the earth before resting?",reference:"Genesis 1–2:3",options:["Five","Six","Seven","Eight"],answer:"Six",explanation:"God completed His work of creation in six days and rested on the seventh."},
 {type:"multiple",prompt:"Who was known as the tax collector before following Jesus?",reference:"Matthew 9:9",options:["Matthew","Philip","James","Bartholomew"],answer:"Matthew",explanation:"Jesus called Matthew from the tax collector’s booth."},
 {type:"truefalse",prompt:"The book of Acts comes before the four Gospels.",reference:"New Testament book order",options:["True","False"],answer:"False",explanation:"Acts follows the four Gospel accounts."},
 {type:"multiple",prompt:"Which city’s walls fell after Israel marched around them?",reference:"Joshua 6:1–20",options:["Jericho","Ai","Hebron","Bethel"],answer:"Jericho",explanation:"The walls of Jericho fell as Israel followed God’s instructions."},
 {type:"blank",prompt:"Thy faith hath made thee ____.",reference:"Mark 5:34 · KJV",options:["whole","strong","wise","free"],answer:"whole",explanation:"Jesus spoke these words to the woman who reached out to Him in faith."},
 {type:"multiple",prompt:"Who baptized Jesus?",reference:"Matthew 3:13–17",options:["Peter","John the Baptist","Andrew","James"],answer:"John the Baptist",explanation:"John baptized Jesus in the Jordan River."},
 {type:"multiple",prompt:"Which New Testament book describes the armour of God?",reference:"Ephesians 6:10–18",options:["Ephesians","Hebrews","Colossians","Romans"],answer:"Ephesians",explanation:"Paul describes the armour of God in his letter to the Ephesians."},
 {type:"truefalse",prompt:"Jesus fed five thousand people with five loaves and two fish.",reference:"Matthew 14:17–21",options:["True","False"],answer:"True",explanation:"Jesus multiplied the small meal to feed the crowd."},
 {type:"multiple",prompt:"Who was the first king of Israel?",reference:"1 Samuel 10:1",options:["David","Saul","Solomon","Rehoboam"],answer:"Saul",explanation:"Samuel anointed Saul as Israel’s first king."},
 {type:"blank",prompt:"The joy of the Lord is your ____.",reference:"Nehemiah 8:10 · KJV",options:["strength","song","shield","hope"],answer:"strength",explanation:"Nehemiah encouraged the people to find strength in the Lord’s joy."}
];
const bookNames: Record<string,string> = {PSA:"Psalms",PRO:"Proverbs",JHN:"John",GEN:"Genesis",MAT:"Matthew",ROM:"Romans",ISA:"Isaiah",LUK:"Luke","1CO":"1 Corinthians",EPH:"Ephesians",HEB:"Hebrews",JAS:"James"};
type Popup = {id:string;title:string;body:string;scripture_reference:string|null;payload?:Record<string,unknown>|null};
export default function DailyExperience() {
 const pathname=usePathname();
 const [history,setHistory]=useState<Array<{book:string;chapter:number;count:number;latest:string}>>([]);
 const [quizOpen,setQuizOpen]=useState(false),[questionIndex,setQuestionIndex]=useState(0),[answers,setAnswers]=useState<string[]>([]),[finished,setFinished]=useState(false),[dailyPopup,setDailyPopup]=useState<Popup|null>(null),[popupOpen,setPopupOpen]=useState(false),[adminPopups,setAdminPopups]=useState<Popup[]>([]),[popupIndex,setPopupIndex]=useState(0);
 const [busy,setBusy]=useState(false),[quizSaved,setQuizSaved]=useState<{score:number;total_questions:number}|null>(null),[quizSaveError,setQuizSaveError]=useState("");
 const now=new Date();
 const today=[now.getFullYear(),String(now.getMonth()+1).padStart(2,"0"),String(now.getDate()).padStart(2,"0")].join("-");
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
 const dailyQuestions=useMemo(()=>{
  // Stable master ordering plus a ten-question daily window guarantees rotation.
  const pool=[...questions];
  let seed=20270101;
  const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  for(let i=pool.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
  const dayNumber=Math.floor(new Date(today+"T12:00:00").getTime()/86400000);
  const start=(dayNumber*10)%pool.length;
  return Array.from({length:Math.min(10,pool.length)},(_,i)=>pool[(start+i)%pool.length]);
 },[today]);
 const quizScore=useMemo(()=>answers.reduce((sum,a,i)=>sum+(a===dailyQuestions[i]?.answer?1:0),0),[answers,dailyQuestions]);
 const current=dailyQuestions[questionIndex];
 function answer(value:string){if(answers[questionIndex]!==undefined)return;setAnswers(prev=>{const next=[...prev];next[questionIndex]=value;return next;});}
 async function finishQuiz(){
  setFinished(true);setBusy(true);setQuizSaveError("");
  try{const response=await fetch("/api/quiz-results",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({quiz_date:today,score:quizScore,total_questions:dailyQuestions.length,answers})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Could not save your result.");setQuizSaved({score:data.attempt.score,total_questions:data.attempt.total_questions});window.localStorage.setItem("orpath-quiz-result-"+today,JSON.stringify({score:quizScore,total:dailyQuestions.length,answers,completedAt:new Date().toISOString()}));}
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
  {quizOpen&&<div className="modal-backdrop" onClick={()=>setQuizOpen(false)}><section className="prayer-modal quiz-experience" style={{maxWidth:600,maxHeight:"90vh",overflowY:"auto"}} onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="section-kicker"><Sparkles size={12} style={{display:"inline",verticalAlign:"-2px",marginRight:6}}/>ORPATH DAILY QUIZ · {questionIndex+1} OF {dailyQuestions.length}</span><h2>{finished?"Your Scripture score": "Grow in the Word"}</h2><p className="quiz-subtitle">{finished?"A moment to reflect on what you have learned.":"A little time in Scripture can shape your whole day."}</p></div><button className="icon-button" onClick={()=>setQuizOpen(false)}><X size={18}/></button></div>{finished?<><div style={{textAlign:"center",padding:"22px 0"}}>{quizSaved&&<p style={{fontSize:11,color:"#4b8b60"}}>Result saved to your OrPath account</p>}{quizSaveError&&<p role="alert" style={{fontSize:11,color:"#b36a54"}}>{quizSaveError}</p>}<strong style={{fontFamily:"Georgia,serif",fontSize:42}}>{quizScore}/{dailyQuestions.length}</strong><p style={{color:"var(--subtext)"}}>{quizScore>=8?"Excellent work. Keep growing in the Word.":quizScore>=5?"Good progress. Revisit the passages and try again.":"A fresh opportunity to learn. Read the references and try again."}</p></div>{dailyQuestions.map((q,i)=><div key={q.reference} style={{borderTop:"1px solid var(--border)",padding:"12px 0",fontSize:12}}><strong>{i+1}. {q.prompt}</strong><p style={{margin:"6px 0",color:answers[i]===q.answer?"#4b8b60":"#b36a54"}}>Your answer: {answers[i]||"Not answered"} · Correct: {q.answer}</p><p style={{color:"var(--subtext)"}}>{q.explanation} ({q.reference})</p></div>)}<button className="solid-button full-button" onClick={()=>{setQuestionIndex(0);setAnswers([]);setFinished(false);}}>Try again</button></>:<><div className="quiz-progress-meta"><span>YOUR PROGRESS</span><strong>{String(questionIndex+1).padStart(2,"0")} <i>/ {String(dailyQuestions.length).padStart(2,"0")}</i></strong></div><div className="quiz-progress-track"><div style={{width:((questionIndex+1)/dailyQuestions.length*100)+"%"}}/></div><div className="quiz-question-type">{current.type==="blank"?"COMPLETE THE VERSE":current.type==="truefalse"?"DISCERN THE STATEMENT":"SCRIPTURE KNOWLEDGE"}</div><h3 className="quiz-question">{current.prompt}</h3><div className="quiz-reference"><BookOpen size={14}/>{current.reference}</div><div className="quiz-options">{current.options.map((option,index)=><button key={option} className={"quiz-option"+(answers[questionIndex]===option?" is-selected":"")+(answers[questionIndex]===option&&option===current.answer?" is-correct":"")} aria-pressed={answers[questionIndex]===option} onClick={()=>answer(option)}><span className="quiz-option-letter">{String.fromCharCode(65+index)}</span><span>{option}</span><span className="quiz-option-check">{answers[questionIndex]===option?<Check size={16}/>:<ChevronRight size={15}/>}</span></button>)}</div>{answers[questionIndex]&&<div className={"quiz-feedback "+(answers[questionIndex]===current.answer?"is-correct":"is-incorrect")}><strong style={{fontSize:12,color:answers[questionIndex]===current.answer?"#4b8b60":"#b36a54"}}>{answers[questionIndex]===current.answer?"Correct":"Not quite — the answer is "+current.answer}</strong><p style={{fontSize:12,color:"var(--subtext)",marginTop:5}}>{current.explanation}</p><button className="solid-button quiz-next" style={{marginTop:10}} onClick={()=>{if(questionIndex===dailyQuestions.length-1)void finishQuiz();else setQuestionIndex(i=>i+1);}}>{questionIndex===dailyQuestions.length-1?"See my score":"Next question"} <ChevronRight size={15}/></button></div>}</>}</section></div>}
 </div>;
}
