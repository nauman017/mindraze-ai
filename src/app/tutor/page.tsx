"use client";

import { Suspense, useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { Bot, Send, Sparkles, UserRound } from "lucide-react";
import { PageHeading } from "@/components/ui";
import { useWorkspace } from "@/components/workspace";
import { nativeBackend, serviceConfigured, studyRequest } from "@/lib/services";
import { incrementUsage, subjects, usageAllowance, type Grade, type Message, type Subject } from "@/lib/study";
import Link from "next/link";

export default function TutorPage() {
  return <Suspense fallback={<p>Loading tutor…</p>}><TutorEntry /></Suspense>;
}

function TutorEntry() {
  const query = useSearchParams();
  const { workspace } = useWorkspace();
  const subject = subjects.find((item) => item === query.get("subject")) ?? "Mathematics";
  const topic = query.get("topic") ?? "";
  const grade = query.get("grade") === "10" ? "Class 10" : query.get("grade") === "9" ? "Class 9" : workspace.profile.grade;
  return <Tutor key={grade + "/" + subject + "/" + topic} grade={grade} initialSubject={subject} initialTopic={topic} />;
}

function Tutor({ grade, initialSubject, initialTopic }: { grade: Grade; initialSubject: Subject; initialTopic: string }) {
  const { workspace, update, catalog, token, planOptions, user } = useWorkspace();
  const [subject, setSubject] = useState(initialSubject);
  const [topic, setTopic] = useState(initialTopic);
  const [difficulty, setDifficulty] = useState("Standard");
  const [draft, setDraft] = useState("");
  const [transcripts, setTranscripts] = useState(workspace.profile.retainTutor ? workspace.messages : {});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [personalization, setPersonalization] = useState("");
  const pending = useRef(false);
  const end = useRef<HTMLDivElement>(null);
  const chapters = catalog.find((course) => course.grade === grade && course.subject === subject && course.status === "published")?.chapters ?? [];
  const chapter = chapters.find((item) => item.topic === topic);
  const messages = transcripts[subject] ?? [];
  const connected = !!token && serviceConfigured;

  useEffect(() => {
    if (messages.length) end.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length]);

  async function send(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || pending.current) return;
    const allowance = usageAllowance(workspace, planOptions, "tutor", subject);
    if (!(nativeBackend && connected) && allowance.used >= allowance.limit) { setError("This subject has reached its monthly tutor allowance."); return; }
    pending.current = true;
    setBusy(true);
    setError("");
    const student: Message = { id: crypto.randomUUID(), role: "student", text };
    const beforeReply = [...messages, student];
    setTranscripts((current) => ({ ...current, [subject]: beforeReply }));
    setDraft("");
    try {
      let result: string;
      if (connected) {
        const response = await studyRequest<{ text: string; personalization?: { difficulty: string; reason: string } }>("tutor", {
          subject, topic: chapter?.topic, grade, language: workspace.profile.language, difficulty,
          messages: beforeReply.slice(-16).map(({ role, text: content }) => ({ role, text: content })),
        }, token);
        if (typeof response.text !== "string" || !response.text.trim()) throw new Error("The tutor returned an empty response. Try again.");
        result = response.text;
        if (response.personalization) setPersonalization(response.personalization.difficulty + " · " + response.personalization.reason);
      } else throw new Error("Sign in to your student account to use the AI tutor.");
      const completed: Message[] = [...beforeReply, { id: crypto.randomUUID(), role: "tutor", text: result }];
      setTranscripts((current) => ({ ...current, [subject]: completed }));
      update((current) => ({
        ...incrementUsage(current, allowance.key),
        messages: current.profile.retainTutor ? { ...current.messages, [subject]: completed.slice(-80) } : {},
      }));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "The tutor is unavailable. Try again.");
      setTranscripts((current) => ({ ...current, [subject]: messages }));
      setDraft(text);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return <><PageHeading title="AI tutor" description="Work through problems, review concepts, and practice at your own pace." />
    <div className="tutor-layout"><section className="panel chat-panel">
      <div className="chat-heading"><span className="feature-icon"><Bot size={23} /></span><div><h2>MindRaze tutor</h2><p>{subject} · {grade}</p></div><span className="status-pill">{connected ? "Signed in" : "Sign in required"}</span></div>
      <div className="messages" role="log" aria-label="Tutor conversation" aria-live="polite">
        <div className="message tutor"><span className="message-icon"><Bot size={18} /></span><p>What are you working on? Choose a topic or send a problem to get started.</p></div>
        {messages.map((message) => <div key={message.id} className={"message " + message.role}><span className="message-icon">{message.role === "tutor" ? <Bot size={18} /> : <UserRound size={18} />}</span><p>{message.text}</p></div>)}
        {busy && <p className="chat-status">Preparing a reply…</p>}<div ref={end} />
      </div>
      {error && <p className="notice error" role="alert">{error}</p>}
      <form className="composer" onSubmit={send}>
        <label className="sr-only" htmlFor="tutor-message">Your message</label>
        <textarea id="tutor-message" rows={2} placeholder="Ask a question…" value={draft} maxLength={2500} onChange={(event) => setDraft(event.target.value)} />
        <button type="submit" className="button primary" aria-label="Send message" disabled={!connected || !draft.trim() || busy}><Send size={19}/></button>
      </form>
    </section><aside className="dashboard-rail">
      <section className="panel form-stack"><h2>Study context</h2>
        <label>Subject<select value={subject} disabled={busy} onChange={(event) => { setSubject(event.target.value as Subject); setTopic(""); setError(""); }}>{subjects.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Chapter or topic<select value={chapter?.topic ?? ""} disabled={busy} onChange={(event) => setTopic(event.target.value)}><option value="">General questions</option>{chapters.map((item) => <option key={item.id} value={item.topic}>{item.title}</option>)}</select></label>
        <label>Difficulty<select value={difficulty} disabled={busy} onChange={(event) => setDifficulty(event.target.value)}><option>Basic</option><option>Standard</option><option>Challenging</option></select></label>
        {personalization && <p className="notice" role="status">{personalization}</p>}
      </section>
      <section className="panel"><h2>Try a prompt</h2><div className="prompt-list">
        {[chapter ? "Explain this topic with an example." : subject === "Mathematics" ? "Solve 3x + 4 = 19" : "How do I use a and an articles?", "Give me a practice exercise."].map((prompt) =>
          <button type="button" className="button secondary" key={prompt} disabled={busy} onClick={() => setDraft(prompt)}><Sparkles size={15} />{prompt}</button>)}
      </div></section>
      {!connected && <div className="notice">{user?.demo ? "Sign in to your student account to use the AI tutor." : "The AI tutor requires an active student session and a configured study service."} {user?.demo && <Link href="/login?next=%2Ftutor">Sign in</Link>}</div>}
      {messages.length > 0 && <button className="button secondary" disabled={busy} onClick={() => {
        setTranscripts((current) => ({ ...current, [subject]: [] }));
        update((current) => ({ ...current, messages: { ...current.messages, [subject]: [] } }));
      }}>Clear {subject} conversation</button>}
    </aside></div>
  </>;
}
