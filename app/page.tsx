"use client";

import { useState } from "react";

type Evaluation = {
  correctness: number; depth: number; relevance: number; totalScore: number;
  feedback: string; strengths: string[]; improvements: string[];
};
type Interview = {
  id: string; status: string; targetRole: string; difficulty: string;
  questions: { id: string; questionText: string; difficulty: string; answerText?: string | null;
    correctness?: number | null; depth?: number | null; relevance?: number | null; totalScore?: number | null;
    feedback?: string | null }[];
  overallScore?: number | null;
};

export default function Home() {
  const [studentName,setStudentName] = useState("");
  const [skills,setSkills] = useState("Java, React, SQL");
  const [targetRole,setTargetRole] = useState("Full Stack Developer");
  const [difficulty,setDifficulty] = useState("INTERMEDIATE");
  const [session,setSession] = useState<Interview|null>(null);
  const [answer,setAnswer] = useState("");
  const [evaluation,setEvaluation] = useState<Evaluation|null>(null);
  const [report,setReport] = useState<{overallScore:number;strengths:string[];weakAreas:string[];suggestions:string[]}|null>(null);
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState("");

  const current = session?.questions?.[session.questions.length-1];

  async function request(url:string, body?:unknown, method?:string) {
    const verb = method || (body ? "POST" : "GET");
    const res = await fetch(url, { method: verb,
      headers: body ? {"Content-Type":"application/json"} : undefined,
      body: body ? JSON.stringify(body) : undefined });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Something went wrong.");
    return data;
  }

  async function start() {
    setLoading(true); setError(""); setEvaluation(null); setAnswer("");
    try {
      const data = await request("/api/interviews", {studentName,skills,targetRole,difficulty});
      setSession(data.session);
    } catch(e) { setError(e instanceof Error ? e.message : "Unable to start interview."); }
    finally { setLoading(false); }
  }

  async function submit() {
    if (!session || !current || !answer.trim()) return;
    setLoading(true); setError("");
    try {
      const data = await request(`/api/interviews/${session.id}/answer`, {questionId:current.id,answer});
      setEvaluation(data.evaluation);
      setSession(data.session);
      setAnswer("");
    } catch(e) { setError(e instanceof Error ? e.message : "Unable to submit answer."); }
    finally { setLoading(false); }
  }

  async function finish() {
    if (!session) return;
    setLoading(true); setError("");
    try {
      const data = await request(`/api/interviews/${session.id}/finish`, undefined, "POST");
      setSession(data.session); setReport(data.report);
    } catch(e) { setError(e instanceof Error ? e.message : "Unable to finish interview."); }
    finally { setLoading(false); }
  }

  const isFinished = session?.status === "COMPLETED";

  return <main className="page">
    <header className="top"><div className="brand">Prep<span>Pilot</span></div><div className="pill">AI MOCK INTERVIEW</div></header>
    <section className="hero">
      <h1>Practice smarter.<br/>Interview with confidence.</h1>
      <p>An adaptive technical mock interview that generates role-specific questions, evaluates your answers and gives you actionable feedback.</p>
    </section>

    {!session ? <div className="grid">
      <section className="card">
        <h2>Set up your interview</h2><p className="sub">Tell us what role you're preparing for. Your AI interviewer will personalize the session.</p>
        <div className="field"><label>Student name</label><input value={studentName} onChange={e=>setStudentName(e.target.value)} placeholder="Enter your name"/></div>
        <div className="field"><label>Skills (comma separated)</label><input value={skills} onChange={e=>setSkills(e.target.value)} placeholder="Java, React, SQL"/></div>
        <div className="field"><label>Target role</label><input value={targetRole} onChange={e=>setTargetRole(e.target.value)} placeholder="Full Stack Developer"/></div>
        <div className="field"><label>Difficulty</label><select value={difficulty} onChange={e=>setDifficulty(e.target.value)}><option value="BEGINNER">Beginner</option><option value="INTERMEDIATE">Intermediate</option><option value="ADVANCED">Advanced</option></select></div>
        <button className="btn full" disabled={loading||!studentName.trim()||!skills.trim()||!targetRole.trim()} onClick={start}>{loading?"Preparing your interview...":"Start interview →"}</button>
        {error&&<div className="error">{error}</div>}
      </section>
      <aside className="card"><h2>How it works</h2><p className="sub">A focused interview flow that adjusts to your performance.</p>
        <div className="steps">
          <div className="step"><div className="num">1</div><div><b>Personalized questions</b><small>Questions generated from your skills, role and selected difficulty.</small></div></div>
          <div className="step"><div className="num">2</div><div><b>AI answer evaluation</b><small>Get correctness, depth and relevance scores with feedback.</small></div></div>
          <div className="step"><div className="num">3</div><div><b>Adaptive difficulty</b><small>Strong answers lead to deeper questions; weaker answers get simpler follow-ups.</small></div></div>
          <div className="step"><div className="num">4</div><div><b>Final performance report</b><small>Review your overall score, strengths and areas to improve.</small></div></div>
        </div>
        {/* <div className="notice">Demo note: AI features require a valid Gemini API key and a reachable PostgreSQL database.</div> */}
      </aside>
    </div> : <section className="card">
      <div className="row"><div><h2>{isFinished?"Interview report":"Your interview"}</h2><p className="sub">{session.targetRole} · {session.questions.length} question(s)</p></div><div className="pill">{isFinished?"COMPLETED":"IN PROGRESS"}</div></div>
      {!isFinished && current && <>
        <div className="meta"><span className="tag">Question {session.questions.length}</span><span className="tag">{current.difficulty}</span><span className="tag">{session.targetRole}</span></div>
        <div className="question">{current.questionText}</div>
        <div className="field"><label>Your answer</label><textarea value={answer} onChange={e=>setAnswer(e.target.value)} placeholder="Type your answer here..."/></div>
        <div className="row"><button className="btn" disabled={loading||!answer.trim()||!!current.answerText} onClick={submit}>{loading?"Evaluating...":"Submit answer"}</button><button className="btn secondary" disabled={loading||session.questions.length<1} onClick={finish}>Finish interview</button></div>
        {error&&<div className="error">{error}</div>}
        {evaluation&&<div style={{marginTop:24}}><div className="row"><h2>Answer evaluation</h2><div className="score">{evaluation.totalScore}/100</div></div><p className="muted">{evaluation.feedback}</p>
          <div className="scoregrid"><div className="scorebox"><b>{evaluation.correctness}</b><small>Correctness</small></div><div className="scorebox"><b>{evaluation.depth}</b><small>Depth</small></div><div className="scorebox"><b>{evaluation.relevance}</b><small>Relevance</small></div></div>
          <b>Strengths</b><ul className="reportlist">{evaluation.strengths?.map((s,i)=><li key={i}>{s}</li>)}</ul>
          <b>Improve next</b><ul className="reportlist">{evaluation.improvements?.map((s,i)=><li key={i}>{s}</li>)}</ul>
          <p className="notice">Your next question is generated based on this answer. Submit it when ready.</p>
        </div>}
      </>}
      {isFinished&&<div><div className="score">{Math.round(session.overallScore||0)}/100</div><p className="sub">Overall interview score</p>
        {report&&<div className="grid" style={{margin:"18px 0"}}>
          <div><b>Strengths</b><ul className="reportlist">{(report.strengths.length?report.strengths:["Complete more answers to identify strengths."]).map((x,i)=><li key={i}>{x}</li>)}</ul></div>
          <div><b>Weak areas & suggestions</b><ul className="reportlist">{(report.weakAreas.length?report.weakAreas:["Keep practising and provide detailed examples."]).map((x,i)=><li key={i}>{x}</li>)}</ul></div>
        </div>}<div className="progress"><div style={{width:`${session.overallScore||0}%`}}/></div>
        {session.questions.map((q,i)=><div key={q.id} style={{borderTop:"1px solid var(--line)",padding:"17px 0"}}><b>Q{i+1}. {q.questionText}</b><p className="muted">Score: {q.totalScore ?? "Not answered"}/100</p>{q.feedback&&<p>{q.feedback}</p>}</div>)}
        <button className="btn" onClick={()=>{setSession(null);setEvaluation(null);setReport(null);setAnswer("");setError("");}}>Start a new interview</button>
      </div>}
    </section>}
    <footer className="footer">PrepPilot · Adaptive AI Mock Interview System</footer>
  </main>;
}
