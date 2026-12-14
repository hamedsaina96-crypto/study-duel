"use client";
import { useState } from "react";
type Q={question:string;options:string[];correctIndex:number;explanation:string};
export default function Home(){
 const [text,setText]=useState(""); const [language,setLanguage]=useState<"fa"|"en">("fa");
 const [count,setCount]=useState(5);
 const [questions,setQuestions]=useState<Q[]>([]); const [answers,setAnswers]=useState<Record<number,number>>({});
 const [loading,setLoading]=useState(false); const [error,setError]=useState("");
 const fa=language==="fa";
 async function makeQuiz(){
  setLoading(true);setError("");setQuestions([]);setAnswers({});
  try{
   const res=await fetch("/api/generate-quiz",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text,language,count})});
   const data=await res.json(); if(!res.ok)throw new Error(data.error||"Quiz generation failed");
   setQuestions(data.questions);
  }catch(e){setError(e instanceof Error?e.message:"Unexpected error");}finally{setLoading(false);}
 }
 const score=questions.reduce((n,q,i)=>n+(answers[i]===q.correctIndex?1:0),0);
 return <main className="page" dir={fa?"rtl":"ltr"}>
  <header className="nav"><div className="brand"><span className="logo">⚔</span>Study Duel</div><select value={language} onChange={e=>setLanguage(e.target.value as "fa"|"en")}><option value="fa">فارسی</option><option value="en">English</option></select></header>
  <section className="hero"><span className="tag">✦ LEARN · DUEL · LEVEL UP</span><h1>{fa?"درس خوندن، این بار دونفره!":"Make studying a duel!"}</h1><p>{fa?"هر بازیکن از متن درسی خودش سؤال می‌گیرد؛ حتی اگر موضوع و زبانش با حریف فرق داشته باشد.":"Each player gets questions from their own material, even when subjects and languages differ."}</p></section>
  <section className="panel"><div className="panelTitle"><span>📚</span><div><h2>{fa?"متن درسی خودت را وارد کن":"Add your study material"}</h2><p>{fa?"برای شروع، متن یک صفحه را اینجا جای‌گذاری کن.":"Paste one page or section to get started."}</p></div></div>
   <textarea value={text} onChange={e=>setText(e.target.value)} placeholder={fa?"متن کتاب یا جزوه‌ات را اینجا وارد کن…":"Paste your textbook or notes here…"}/>
   <div className="countControl"><label htmlFor="question-count">{fa?"تعداد سؤال‌ها":"Number of questions"}</label><div className="countOptions">{[5,10,15,20].map(n=><button type="button" key={n} className={count===n?"countChoice active":"countChoice"} onClick={()=>setCount(n)}>{n}</button>)}<input id="question-count" type="number" min="1" max="50" value={count} onChange={e=>setCount(Math.max(1,Math.min(50,Number(e.target.value)||1)))} aria-label={fa?"تعداد دلخواه سؤال":"Custom question count"}/></div><small>{fa?"تعداد دلخواه از ۱ تا ۵۰ سؤال":"Choose any number from 1 to 50"}</small></div>
   <div className="actions"><small>{fa?"حداقل ۸۰ نویسه؛ سؤال‌ها فقط از همین متن ساخته می‌شوند.":"At least 80 characters. Questions are based only on this text."}</small><button onClick={makeQuiz} disabled={loading||text.trim().length<80}>{loading?(fa?"در حال ساخت سؤال‌ها…":"Generating…"):(fa?`⚡ ساخت ${count} سؤال`:`⚡ Generate ${count} questions`)}</button></div>
   {error&&<div className="error">{error}</div>}
  </section>
  {questions.length>0&&<section className="panel"><div className="quizHead"><div><span className="tag">ROUND 01</span><h2>{fa?"چالش تو آماده است!":"Your quiz is ready!"}</h2></div><div className="score">{score}<small>/{questions.length}</small></div></div>
   {questions.map((q,i)=><article className="question" key={i}><h3><span className="num">{i+1}</span>{q.question}</h3><div className="options">{q.options.map((o,j)=><button key={j} className={answers[i]===j?"option selected":"option"} onClick={()=>setAnswers(a=>({...a,[i]:j}))}><b>{String.fromCharCode(65+j)}</b>{o}</button>)}</div>
   {answers[i]!==undefined&&<div className={answers[i]===q.correctIndex?"explain correct":"explain incorrect"}><strong>{answers[i]===q.correctIndex?(fa?"آفرین، درست بود! 🎉":"Correct! 🎉"):(fa?"پاسخ درست:":"Correct answer:")} {q.options[q.correctIndex]}</strong><p>{q.explanation}</p></div>}</article>)}
  </section>}
  <footer>Study Duel <span>✦</span> {fa?"نسخه آزمایشی":"Early preview"}</footer>
 </main>;
}