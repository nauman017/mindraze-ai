"use client";

import { Suspense, useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { BookOpenText, Send, UserRound } from "lucide-react";
import { useWorkspace } from "@/components/workspace";
import { nativeBackend, serviceConfigured, studyRequest } from "@/lib/services";
import { grades, incrementUsage, subjects, usageAllowance, type Grade, type Message, type Subject } from "@/lib/study";
import Link from "next/link";
import { bookSolution } from "@/lib/book-solutions";
import { StudyInline, TutorMarkdown } from "@/components/tutor-markdown";
import { ProcessingStatus } from "@/components/ui";
import { signInLink } from "@/lib/workspace-navigation";

export default function TutorPage() {
  return <Suspense fallback={<p>Loading tutor…</p>}><TutorEntry /></Suspense>;
}

function TutorEntry() {
  const query = useSearchParams();
  const { workspace } = useWorkspace();
  const subject = subjects.find((item) => item === query.get("subject")) ?? "Mathematics";
  const topic = query.get("topic") ?? "";
  const chapterId = query.get("chapter") ?? "";
  const courseId = query.get("course") ?? "";
  const solution = query.get("solution") ?? "";
  const exercise = query.get("mode") === "exercise";
  const examFocus = query.get("exam") === "1";
  const grade = query.get("grade") === "10" ? "Class 10" : query.get("grade") === "9" ? "Class 9" : workspace.profile.grade;
  return <Tutor key={grade + "/" + subject + "/" + courseId + "/" + chapterId + "/" + topic + "/" + exercise + "/" + solution + "/" + examFocus} initialSolution={solution} initialExercise={exercise} grade={grade} initialSubject={subject} initialTopic={topic} initialChapterId={chapterId} initialCourseId={courseId} examFocus={examFocus} loginHref={signInLink("/tutor", query.toString())} />;
}

type ExerciseReference = { solution: string; chapterId: string; topic: string; courseId?: string; subject?: Subject; grade?: Grade };

function Tutor({ grade: initialGrade, initialSubject, initialTopic, initialChapterId, initialCourseId, initialExercise, initialSolution, examFocus, loginHref }: { initialSolution: string; initialExercise: boolean; grade: Grade; initialSubject: Subject; initialTopic: string; initialChapterId: string; initialCourseId: string; examFocus: boolean; loginHref: string }) {
  const { workspace, update, catalog, token, planOptions, user } = useWorkspace();
  const [grade, setGrade] = useState(initialGrade);
  const [subject, setSubject] = useState(initialSubject);
  const [topic, setTopic] = useState(initialTopic);
  const [chapterId, setChapterId] = useState(initialChapterId);
  const [courseId, setCourseId] = useState(initialCourseId);
  const [difficulty, setDifficulty] = useState("Standard");
  const [showControls, setShowControls] = useState(false);
  const [exercise, setExercise] = useState(initialExercise);
  const [solution, setSolution] = useState(initialSolution);
  const [draft, setDraft] = useState(() => initialSolution ? "Explain this question step by step." : "");
  const [chatId, setChatId] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [personalization, setPersonalization] = useState("");
  const pending = useRef(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const conversation = useRef<HTMLDivElement>(null);
  const editions = catalog.filter((item) => item.grade === grade && item.subject === subject && item.status === "published");
  const course = editions.find((item) => item.id === courseId) ?? editions[0];
  const chapters = course?.chapters ?? [];
  const startingPoint = course ? workspace.courseStartingPoints?.[course.id] : undefined;
  const topics = [...new Set(chapters.flatMap((item) => [item.topic, ...(item.topics ?? [])]))];
  const selectedTopic = topics.includes(topic) ? topic : "";
  const source = course && solution ? bookSolution(course.id, chapterId, solution) : undefined;
  const savedChats = workspace.profile.retainTutor ? (workspace.tutorChats ?? []).slice(0, 3) : [];
  const connected = !!token && serviceConfigured;

  function resetChat() {
    setExercise(false); setSolution(""); setChatId(""); setMessages([]); setDraft(""); setError(""); setPersonalization("");
  }

  useEffect(() => {
    if (conversation.current) conversation.current.scrollTop = conversation.current.scrollHeight;
  }, [chatId, messages.length, busy]);

  async function send(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || pending.current || !connected) return;
    const allowance = usageAllowance(workspace, planOptions, "tutor", subject);
    if (!(nativeBackend && connected) && allowance.used >= allowance.limit) { setError("Your plan has reached its monthly tutor allowance."); return; }
    pending.current = true;
    setBusy(true);
    setError("");
    const student: Message = { id: crypto.randomUUID(), role: "student", text };
    const beforeReply = [...messages, student];
    setMessages(beforeReply);
    setDraft("");
    try {
      let result: string;
      let exerciseReference: ExerciseReference | null | undefined;
      if (connected) {
        const response = await studyRequest<{ text: string; personalization?: { difficulty: string; reason: string }; exerciseReference?: typeof exerciseReference }>("tutor", {
          mode: exercise || source ? "exercise" : undefined, solution: source ? solution : undefined, subject, topic: selectedTopic || undefined, chapterId: chapterId || undefined, courseId: course?.id, grade, language: workspace.profile.language, difficulty, startingPoint, examFocus,
          messages: beforeReply.slice(-5).map(({ role, text: content }, index, turns) => ({ role, text: index === turns.length - 1 ? content : content.slice(0, 750) })),
        }, token);
        if (typeof response.text !== "string" || !response.text.trim()) throw new Error("The tutor returned an empty response. Try again.");
        result = response.text;
        exerciseReference = response.exerciseReference;
        if (exerciseReference) {
          setSolution(exerciseReference.solution);
          setChapterId(exerciseReference.chapterId);
          setTopic(exerciseReference.topic);
          if (exerciseReference.grade) setGrade(exerciseReference.grade);
          if (exerciseReference.subject) setSubject(exerciseReference.subject);
          if (exerciseReference.courseId) setCourseId(exerciseReference.courseId);
        } else if (exerciseReference === null) setSolution("");
        if (response.personalization) setPersonalization(response.personalization.difficulty + " · " + response.personalization.reason);
      } else throw new Error("Sign in to your student account to use the AI tutor.");
      const completed: Message[] = [...beforeReply, { id: crypto.randomUUID(), role: "tutor", text: result }];
      const id = chatId || crypto.randomUUID();
      setChatId(id);
      setMessages(completed);
      setExercise(false);
      update((current) => ({
        ...incrementUsage(current, allowance.key),
        messages: {},
        tutorChats: current.profile.retainTutor ? [{ id, subject, grade, topic, chapterId, courseId: course?.id,
          ...(source && exerciseReference !== null ? { solution } : {}), ...exerciseReference, messages: completed.slice(-40),
        }, ...(current.tutorChats ?? []).filter((chat) => chat.id !== id)].slice(0, 3) : [],
      }));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "The tutor is unavailable. Try again.");
      setMessages(messages);
      setDraft(text);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  const prompts = [selectedTopic ? "Explain this topic with an example." : subject === "Mathematics" ? "Solve 3x + 4 = 19" : "Explain a key idea from this subject.", "Give me a practice exercise."];
  const promptButtons = prompts.map((prompt) => <button type="button" className="button secondary" key={prompt} disabled={busy} onClick={() => {
    setExercise(false);
    setDraft(prompt);
    setShowControls(false);
    input.current?.focus();
  }}>{prompt}</button>);

  return <div className="tutor-layout"><section className="chat-panel" aria-label="AI tutor">
      <div className="chat-heading"><div><h1>MindRaze tutor</h1><p>{subject} · {grade}</p></div><button type="button" className="button secondary tutor-controls-toggle" aria-expanded={showControls} aria-controls="tutor-controls" onClick={() => setShowControls(!showControls)}>{showControls ? "Close" : "Chats & settings"}</button></div>
      <div ref={conversation} className="messages" role="log" aria-label="Tutor conversation" aria-live="polite">
        {!messages.length && <div className="tutor-welcome">
          <h2>What are you working on?</h2>
          <p>Ask a study question from any subject or level, or paste a textbook exercise.{!connected && <> <Link href={loginHref}>Sign in to ask the tutor.</Link></>}</p>
          <div className="prompt-list">{promptButtons}</div>
        </div>}
        {messages.map((message) => <div key={message.id} className={"message " + message.role}><span className="message-icon">{message.role === "tutor" ? <BookOpenText size={18} aria-hidden /> : <UserRound size={18} aria-hidden />}</span>{message.role === "tutor" ? <TutorMarkdown text={message.text} /> : <p dir="auto"><StudyInline text={message.text} /></p>}</div>)}
        {busy && <ProcessingStatus>Preparing a reply…</ProcessingStatus>}
      </div>
      {error && <p className="notice error" role="alert">{error}</p>}
      <div className="tutor-study-tools">
        {source && <span>{source.section.title}, question {source.item.number} · printed page {source.item.page} <button type="button" className="text-link" disabled={busy} onClick={() => { setSolution(""); setExercise(false); if (!messages.length) setDraft(""); }}>Clear exercise</button></span>}
        <button type="button" className="text-link" aria-pressed={exercise || Boolean(source)} disabled={busy || Boolean(source)} onClick={() => {
          setExercise(!exercise);
          input.current?.focus();
        }}>Textbook exercise</button>
        {exercise && <span id="tutor-exercise-help">Enter an exercise and question number, or paste the full question. <Link href="/notes">Extract text from a photo</Link></span>}
      </div>
      <form className="composer" onSubmit={send}>
        <label className="sr-only" htmlFor="tutor-message">Your message</label>
        <textarea ref={input} id="tutor-message" rows={2} aria-describedby={exercise ? "tutor-exercise-help" : undefined}
          placeholder={exercise ? "Exercise 2.1, Question 3" : "Ask a study question…"} value={draft} maxLength={2500} onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} />
        <button type="submit" className="button primary" aria-label="Send message" disabled={!connected || !draft.trim() || busy}><Send size={19}/></button>
      </form>
    </section><aside id="tutor-controls" className={"tutor-controls" + (showControls ? " tutor-controls-open" : "")}>
      <section className="panel form-stack"><h2>Chats</h2>
        <button className="button secondary" disabled={busy} onClick={() => { resetChat(); setShowControls(false); }}>New chat</button>
        {savedChats.map((chat) => <button key={chat.id} className="button secondary" disabled={busy} aria-pressed={chat.id === chatId} onClick={() => {
          resetChat(); setShowControls(false); setChatId(chat.id); setGrade(chat.grade); setSubject(chat.subject); setTopic(chat.topic); setChapterId(chat.chapterId ?? ""); setCourseId(chat.courseId ?? ""); setSolution(chat.solution ?? ""); setMessages(chat.messages);
        }}>{chat.grade} · {chat.subject} · {chat.topic || "General questions"}</button>)}
        {messages.length > 0 && <button className="button secondary" disabled={busy} onClick={() => {
          update((current) => ({ ...current, messages: {}, tutorChats: (current.tutorChats ?? []).filter((chat) => chat.id !== chatId) }));
          resetChat();
        }}>Clear current chat</button>}
      </section>
      <section className="panel form-stack"><h2>Study context</h2>
        <label>Class<select value={grade} disabled={busy} onChange={(event) => { setGrade(event.target.value as Grade); setCourseId(""); setTopic(""); setChapterId(""); resetChat(); }}>{grades.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Subject<select value={subject} disabled={busy} onChange={(event) => { setSubject(event.target.value as Subject); setCourseId(""); setTopic(""); setChapterId(""); resetChat(); }}>{subjects.map((item) => <option key={item}>{item}</option>)}</select></label>
        {editions.length > 1 && <label>Textbook track<select value={course?.id ?? ""} disabled={busy} onChange={(event) => { setCourseId(event.target.value); setTopic(""); setChapterId(""); resetChat(); }}>{editions.map((edition) => <option key={edition.id} value={edition.id}>{edition.curriculumTrack ?? "Matric-Tech"}</option>)}</select></label>}
        <label>Chapter or topic<select value={selectedTopic} disabled={busy} onChange={(event) => { setTopic(event.target.value); setChapterId(""); resetChat(); }}><option value="">General questions</option>{topics.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>{startingPoint ? "Starting pace from your course check-in" : "Preferred starting pace"}<select value={startingPoint ? (startingPoint.confidence === "new" ? "Basic" : startingPoint.confidence === "confident" ? "Challenging" : "Standard") : difficulty} disabled={busy || !!startingPoint} onChange={(event) => setDifficulty(event.target.value)}><option>Basic</option><option>Standard</option><option>Challenging</option></select></label>
        {personalization && <p className="notice" role="status">{personalization}</p>}
      </section>
      {messages.length > 0 && <section className="panel"><h2>Try a prompt</h2><div className="prompt-list">{promptButtons}</div></section>}
      {!connected && <div className="notice">{user?.demo ? "Sign in to your student account to use the AI tutor." : "The AI tutor requires an active student session and a configured study service."} {user?.demo && <Link href={loginHref}>Sign in</Link>}</div>}
    </aside></div>;
}
