"use client";
import { useEffect, useState } from "react";
import AccountPanel from "@/components/account-panel";
type Q={question:string;options:string[];correctIndex:number;explanation:string};
type RoomView={code:string;status:"waiting"|"active";players:{id:string;name:string;ready:boolean;connected:boolean}[]};
export default function Home(){
 const [text,setText]=useState(""); const [language,setLanguage]=useState<"fa"|"en">("fa");
 const [count,setCount]=useState(5);
 const [timerMode,setTimerMode]=useState<"off"|"fast"|"medium"|"slow">("off");
 const [currentQuestion,setCurrentQuestion]=useState(0);
 const [secondsLeft,setSecondsLeft]=useState(0);
 const [timeUp,setTimeUp]=useState(false);
 const timerSeconds=timerMode==="fast"?15:timerMode==="medium"?30:timerMode==="slow"?60:0;
 const [questions,setQuestions]=useState<Q[]>([]); const [answers,setAnswers]=useState<Record<number,number>>({});
 const [loading,setLoading]=useState(false); const [error,setError]=useState("");
 const [playerName,setPlayerName]=useState(""); const [roomCode,setRoomCode]=useState(""); const [playerId,setPlayerId]=useState("");
 const [room,setRoom]=useState<RoomView|null>(null); const [roomBusy,setRoomBusy]=useState(false); const [roomError,setRoomError]=useState(""); const [copied,setCopied]=useState(false);
 const fa=language==="fa";
 useEffect(()=>{
  if(!questions.length||timerMode==="off"||answers[currentQuestion]!==undefined||timeUp)return;
  const tick=window.setInterval(()=>setSecondsLeft(s=>{if(s<=1){window.clearInterval(tick);setTimeUp(true);return 0;}return s-1;}),1000);
  return ()=>window.clearInterval(tick);
 },[questions.length,currentQuestion,timerMode,answers,timeUp]);
 useEffect(()=>{const invite=new URLSearchParams(window.location.search).get("room");if(invite&&!room)setRoomCode(invite.toUpperCase().slice(0,8));},[]);
 useEffect(()=>{if(!room||!playerId)return;const scheme=window.location.protocol==="https:"?"wss":"ws";const socket=new WebSocket(`${scheme}://${window.location.host}/api/rooms?code=${room.code}&playerId=${encodeURIComponent(playerId)}`);socket.onmessage=(event)=>{try{const data=JSON.parse(event.data);if(data.type==="room")setRoom(data.room);}catch{}};return ()=>socket.close();},[room?.code,playerId]);
 async function roomAction(action:"create"|"join"|"ready"){setRoomBusy(true);setRoomError("");try{const id=playerId||localStorage.getItem("study-duel-player-id")||crypto.randomUUID();const res=await fetch("/api/rooms",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,code:roomCode,name:playerName,playerId:id})});const data=await res.json();if(!res.ok)throw new Error(data.error||"Room action failed");localStorage.setItem("study-duel-player-id",id);setPlayerId(id);setRoom(data.room);setRoomCode(data.room.code);const url=new URL(window.location.href);url.searchParams.set("room",data.room.code);window.history.replaceState({}, "",url.toString());}catch(e){setRoomError(e instanceof Error?e.message:"خطای نامشخص");}finally{setRoomBusy(false);}}
 async function copyInvite(){const invite=`${window.location.origin}?room=${room?.code}`;try{await navigator.clipboard.writeText(invite);setCopied(true);setTimeout(()=>setCopied(false),1800);}catch{setRoomError(fa?"کپی خودکار نشد؛ کد اتاق را دستی بفرست.":"Could not copy; share the room code manually.");}}
 async function makeQuiz(){
  setLoading(true);setError("");setQuestions([]);setAnswers({});setCurrentQuestion(0);setTimeUp(false);setSecondsLeft(timerSeconds);
  try{
   const res=await fetch("/api/generate-quiz",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text,language,count})});
   const data=await res.json(); if(!res.ok)throw new Error(data.error||"Quiz generation failed");
   setQuestions(data.questions);
  }catch(e){setError(e instanceof Error?e.message:"Unexpected error");}finally{setLoading(false);}
 }
 const score=questions.reduce((n,q,i)=>n+(answers[i]===q.correctIndex?1:0),0);
 return <main className="page" dir={fa?"rtl":"ltr"}>
  <header className="nav"><div className="brand"><span className="logo">⚔</span>Study Duel</div><select value={language} onChange={e=>setLanguage(e.target.value as "fa"|"en")}><option value="fa">فارسی</option><option value="en">English</option></select></header>
  <AccountPanel />
  <section className="hero"><span className="tag">✦ LEARN · DUEL · LEVEL UP</span><h1>{fa?"درس خوندن، این بار دونفره!":"Make studying a duel!"}</h1><p>{fa?"هر بازیکن از متن درسی خودش سؤال می‌گیرد؛ حتی اگر موضوع و زبانش با حریف فرق داشته باشد.":"Each player gets questions from their own material, even when subjects and languages differ."}</p></section>
  <section className="panel"><div className="panelTitle"><span>⚔️</span><div><h2>{fa?"اتاق دوئل":"Duel room"}</h2><p>{fa?"بدون ثبت‌نام؛ فقط یک اسم انتخاب کن و دوستت را دعوت کن.":"No account needed. Choose a name and invite your opponent."}</p></div></div>
   {!room?<><input value={playerName} onChange={e=>setPlayerName(e.target.value)} placeholder={fa?"اسم نمایشی تو":"Your display name"} maxLength={24} className="roomInput"/><div className="roomActions"><button disabled={roomBusy||!playerName.trim()} onClick={()=>roomAction("create")}>{fa?"ساخت اتاق جدید":"Create room"}</button><input value={roomCode} onChange={e=>setRoomCode(e.target.value.toUpperCase().slice(0,8))} placeholder={fa?"کد ۸ رقمی اتاق":"8-character room code"} maxLength={8}/><button disabled={roomBusy||!playerName.trim()||roomCode.length!==8} onClick={()=>roomAction("join")}>{fa?"ورود به اتاق":"Join room"}</button></div></>:<><div className="roomCode"><span>{fa?"کد دعوت":"Invite code"}</span><strong>{room.code}</strong><button onClick={copyInvite}>{copied?(fa?"کپی شد":"Copied"):(fa?"کپی لینک دعوت":"Copy invite link")}</button></div><div className="players">{room.players.map(p=><div className="player" key={p.id}><span>{p.name}{p.id===playerId?(fa?" (تو)":" (you)"):""}</span><small>{p.connected?(fa?"آنلاین":"Online"):(fa?"در انتظار اتصال":"Waiting")} · {p.ready?(fa?"آماده":"Ready"):(fa?"آماده نیست":"Not ready")}</small></div>)}</div><p>{room.status==="active"?(fa?"هر دو بازیکن آماده‌اند! مرحله بعدی بازی به‌زودی اضافه می‌شود.":"Both players are ready! The next game phase is coming next."):(fa?"منتظر ورود حریف و اعلام آمادگی هر دو نفر هستیم.":"Waiting for your opponent and both players to get ready.")}</p><button disabled={roomBusy||room.players.length!==2||room.players.find(p=>p.id===playerId)?.ready} onClick={()=>roomAction("ready")}>{fa?"من آماده‌ام":"I'm ready"}</button></>}
   {roomError&&<div className="error">{roomError}</div>}
  </section>
  <section className="panel"><div className="panelTitle"><span>📚</span><div><h2>{fa?"متن درسی خودت را وارد کن":"Add your study material"}</h2><p>{fa?"برای شروع، متن یک صفحه را اینجا جای‌گذاری کن.":"Paste one page or section to get started."}</p></div></div>
   <textarea value={text} onChange={e=>setText(e.target.value)} placeholder={fa?"متن کتاب یا جزوه‌ات را اینجا وارد کن…":"Paste your textbook or notes here…"}/>
   <div className="timerControl"><label htmlFor="timer-mode">{fa?"زمان پاسخ‌گویی هر سؤال":"Time per question"}</label><select id="timer-mode" value={timerMode} onChange={e=>{const mode=e.target.value as "off"|"fast"|"medium"|"slow";setTimerMode(mode);setSecondsLeft(mode==="fast"?15:mode==="medium"?30:mode==="slow"?60:0);setTimeUp(false);}}><option value="off">{fa?"بدون تایمر":"No timer"}</option><option value="fast">{fa?"سریع · ۱۵ ثانیه":"Fast · 15 seconds"}</option><option value="medium">{fa?"متوسط · ۳۰ ثانیه":"Medium · 30 seconds"}</option><option value="slow">{fa?"کند · ۶۰ ثانیه":"Slow · 60 seconds"}</option></select><small>{fa?"این تنظیم فعلاً برای آزمون همین دستگاه اعمال می‌شود.":"This setting currently applies to this device's quiz."}</small></div>
   <div className="countControl"><label htmlFor="question-count">{fa?"تعداد سؤال‌ها":"Number of questions"}</label><div className="countOptions">{[5,10,15,20].map(n=><button type="button" key={n} className={count===n?"countChoice active":"countChoice"} onClick={()=>setCount(n)}>{n}</button>)}<input id="question-count" type="number" min="1" max="50" value={count} onChange={e=>setCount(Math.max(1,Math.min(50,Number(e.target.value)||1)))} aria-label={fa?"تعداد دلخواه سؤال":"Custom question count"}/></div><small>{fa?"تعداد دلخواه از ۱ تا ۵۰ سؤال":"Choose any number from 1 to 50"}</small></div>
   <div className="actions"><small>{fa?"حداقل ۸۰ نویسه؛ سؤال‌ها فقط از همین متن ساخته می‌شوند.":"At least 80 characters. Questions are based only on this text."}</small><button onClick={makeQuiz} disabled={loading||text.trim().length<80}>{loading?(fa?"در حال ساخت سؤال‌ها…":"Generating…"):(fa?`⚡ ساخت ${count} سؤال`:`⚡ Generate ${count} questions`)}</button></div>
   {error&&<div className="error">{error}</div>}
  </section>
  {questions.length>0&&<section className="panel"><div className="quizHead"><div><span className="tag">ROUND 01</span><h2>{fa?"چالش تو آماده است!":"Your quiz is ready!"}</h2></div><div className="score">{score}<small>/{questions.length}</small></div></div>
   {currentQuestion<questions.length&&(()=>{const q=questions[currentQuestion];const answered=answers[currentQuestion]!==undefined;return <article className="question" key={currentQuestion}><div className="questionMeta"><span>{fa?"سؤال "+(currentQuestion+1)+" از "+questions.length:"Question "+(currentQuestion+1)+" of "+questions.length}</span>{timerMode!=="off"&&<strong className={secondsLeft<=5?"timer urgent":"timer"}>{secondsLeft} {fa?"ثانیه":"sec"}</strong>}</div><h3><span className="num">{currentQuestion+1}</span>{q.question}</h3><div className="options">{q.options.map((o,j)=><button key={j} disabled={answered||timeUp} className={answers[currentQuestion]===j?"option selected":"option"} onClick={()=>setAnswers(a=>({...a,[currentQuestion]:j}))}><b>{String.fromCharCode(65+j)}</b>{o}</button>)}</div>
   {answered&&<div className={answers[currentQuestion]===q.correctIndex?"explain correct":"explain incorrect"}><strong>{answers[currentQuestion]===q.correctIndex?(fa?"آفرین، درست بود! 🎉":"Correct! 🎉"):(fa?"پاسخ درست:":"Correct answer:")} {q.options[q.correctIndex]}</strong><p>{q.explanation}</p></div>}
   {timeUp&&!answered&&<div className="error">{fa?"زمان این سؤال تمام شد. پاسخ ثبت نشد.":"Time is up. No answer was recorded."}</div>}
   <button className="nextQuestion" disabled={!answered&&!timeUp} onClick={()=>{setCurrentQuestion(i=>i+1);setTimeUp(false);setSecondsLeft(timerSeconds);}}>{currentQuestion===questions.length-1?(fa?"پایان آزمون":"Finish quiz"):(fa?"سؤال بعدی ←":"Next question →")}</button>
   </article>})()}
   {currentQuestion>=questions.length&&<div className="finishQuiz"><h3>{fa?"آزمون تمام شد!":"Quiz completed!"}</h3><p>{fa?"امتیاز تو: "+score+" از "+questions.length:"Your score: "+score+" / "+questions.length}</p></div>}
  </section>}
  <footer>Study Duel <span>✦</span> {fa?"نسخه آزمایشی":"Early preview"}</footer>
 </main>;
}