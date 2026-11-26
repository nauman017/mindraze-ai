"use client";

import Link from "next/link";
import { Suspense, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, ClipboardList, RotateCcw } from "lucide-react";
import { Empty, PageHeading, SubjectIcon } from "@/components/ui";
import { useWorkspace } from "@/components/workspace";
import { curriculumQuizzes as quizzes } from "@/lib/curriculum";
import { gradeAnswer as matches, type LearningLevel } from "@/lib/personalization";
import { nativeBackend, studyRequest } from "@/lib/services";
import { dateLabel, percent, subjects, type Attempt, type Quiz } from "@/lib/study";

export default function PracticePage() {
  return <Suspense fallback={<p>Loading practice…</p>}><Practice /></Suspense>;
}

function Practice() {
  const query = useSearchParams();
  const router = useRouter();
  const { user, workspace, update, token, syncing } = useWorkspace();
  const setId = query.get("set");
  const quizId = query.get("quiz");
  const attemptId = query.get("attempt");
  const studySet = workspace.sets.find((set) => set.id === setId && set.format !== "Revision notes");
  const fromNotes: Quiz | undefined = studySet && { id: "notes-" + studySet.id, title: studySet.title, subject: studySet.subject, topic: "Source review", difficulty: studySet.difficulty, questions: studySet.questions };
  const quiz = fromNotes ?? quizzes.find((item) => item.id === quizId);
  const attempt = workspace.attempts.find((item) => item.id === attemptId);
  const draftKey = "mindraze.quiz." + user?.id + "." + quiz?.id;

  if (attempt) return <Results attempt={attempt} retry={attempt.quizId.startsWith("notes-") ? "/practice?set=" + attempt.quizId.slice(6) : "/practice?quiz=" + attempt.quizId} />;
  if (quiz) return <QuizPlayer key={quiz.id} quiz={quiz} draftKey={draftKey} onComplete={async (responses, submissionId) => {
    const graded = quiz.questions.filter((question) => !question.subjective);
    const remoteQuiz = !studySet || workspace.notes.some((note) => note.id === studySet.noteId && note.revision !== undefined);
    const result: Attempt = nativeBackend && token && remoteQuiz
      ? (await studyRequest<{ attempt: Attempt }>("practice/submit", { submissionId, quizId: quiz.id, responses }, token)).attempt
      : { id: submissionId, title: quiz.title, quizId: quiz.id, date: new Date().toISOString(), subject: quiz.subject, topic: quiz.topic, quiz, responses, graded: graded.length, correct: graded.filter((question) => matches(responses[question.id] ?? "", question.answer)).length };
    update((current) => ({ ...current, attempts: [result, ...current.attempts.filter((attempt) => attempt.id !== result.id)] }));
    try { sessionStorage.removeItem(draftKey); } catch {}
    router.replace("/practice?attempt=" + result.id);
  }} />;
  if (syncing && (setId || attemptId)) return <p aria-busy="true">Loading saved practice…</p>;
  if (setId || quizId || attemptId) return <Empty title="Practice item unavailable" action={<Link className="button primary" href="/practice">Find a quiz</Link>}>This quiz or attempt could not be found in your workspace.</Empty>;

  return <QuizCatalog key={workspace.profile.grade + "/" + query.get("subject")} initialSubject={query.get("subject") ?? "All"} />;
}

function QuizCatalog({ initialSubject }: { initialSubject: string }) {
  const { workspace, token } = useWorkspace();
  const [subject, setSubject] = useState(subjects.some((value) => value === initialSubject) ? initialSubject : "All");
  const [difficulty, setDifficulty] = useState("All");
  const grade = workspace.profile.grade;
  const available = quizzes.filter((quiz) => quiz.grade === grade);
  const [practiceSubject, setPracticeSubject] = useState(subjects.find((item) => item === initialSubject) ?? "Mathematics");
  const [practiceTopic, setPracticeTopic] = useState("");
  const [suggestion, setSuggestion] = useState<{ quizId: string; topic: string; level: LearningLevel; availableDifficulty: string }>();
  const [problem, setProblem] = useState("");
  const [loading, setLoading] = useState(false);
  const topics = [...new Set(available.filter((quiz) => quiz.subject === practiceSubject).map((quiz) => quiz.topic))];
  const all = [...available.map((quiz) => ({ quiz, href: "/practice?quiz=" + quiz.id })), ...workspace.sets.filter((set) => set.format !== "Revision notes").map((set) => ({
    quiz: { ...set, topic: "Source review" }, href: "/practice?set=" + set.id,
  }))];
  const visible = all.filter(({ quiz }) => (subject === "All" || subject === quiz.subject) && (difficulty === "All" || difficulty === quiz.difficulty));
  return <><PageHeading title="Practice zone" description="Test your understanding and review your answers after each quiz." />
    {nativeBackend && token && <section className="panel spaced"><h2>Practice picked for you</h2><p>Get a {grade} quiz based on your recent results for that topic.</p>
      <form className="form-stack" onSubmit={async (event) => {
        event.preventDefault();
        setLoading(true);
        setProblem("");
        try { setSuggestion(await studyRequest<NonNullable<typeof suggestion>>("practice/recommend", { grade, subject: practiceSubject, topic: practiceTopic }, token)); }
        catch (error) { setProblem(error instanceof Error ? error.message : "A recommendation is unavailable."); }
        finally { setLoading(false); }
      }}>
        <div className="grid two"><label>Subject<select value={practiceSubject} disabled={loading} onChange={(event) => { setPracticeSubject(event.target.value as typeof practiceSubject); setPracticeTopic(""); setSuggestion(undefined); setProblem(""); }}>{subjects.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label>Topic<select value={practiceTopic} disabled={loading} onChange={(event) => { setPracticeTopic(event.target.value); setSuggestion(undefined); setProblem(""); }}><option value="">Choose a topic</option>{topics.map((topic) => <option key={topic}>{topic}</option>)}</select></label></div>
        <div><button className="button primary" disabled={loading || !topics.length}>{loading ? "Finding practice…" : "Suggest a quiz"}</button></div>
      </form>
      {problem && <p className="notice error" role="alert">{problem}</p>}
      {suggestion && <><p className="notice" role="status">{suggestion.topic} · {suggestion.level.reason} The available quiz is {suggestion.availableDifficulty.toLowerCase()}.</p><Link className="button secondary" href={"/practice?quiz=" + suggestion.quizId}>Open suggested quiz</Link></>}
    </section>}
    <div className="filter-bar"><label>Subject<select value={subject} onChange={(event) => setSubject(event.target.value)}><option>All</option>{subjects.map((item) => <option key={item}>{item}</option>)}</select></label>
      <label>Difficulty<select value={difficulty} onChange={(event) => setDifficulty(event.target.value)}><option>All</option><option>Basic</option><option>Standard</option><option>Challenging</option></select></label></div>
    {visible.length ? <div className="grid two">{visible.map(({ quiz, href }) => <article className="panel catalog-card" key={href}><div className="section-heading"><SubjectIcon subject={quiz.subject} /><span className="status-pill">{quiz.difficulty}</span></div>
      <h2>{quiz.title}</h2><p>{quiz.subject} · {quiz.topic}</p><p className="meta-line"><ClipboardList size={17} />{quiz.questions.length} questions</p><Link href={href} className="button primary">Start quiz</Link>
    </article>)}</div> : <Empty title="No matching quizzes">Change the filters or generate a quiz from your notes.</Empty>}
    <section className="panel spaced"><h2>Recent attempts</h2>{workspace.attempts.length ? <ul className="history-list">{workspace.attempts.slice(0, 5).map((attempt) => <li key={attempt.id}><Link href={"/practice?attempt=" + attempt.id}>{attempt.title}</Link><span>{attempt.graded ? percent(attempt.correct, attempt.graded) + "%" : "Self-review"} · {dateLabel(attempt.date)}</span></li>)}</ul> : <p>Completed quizzes will appear here.</p>}</section>
  </>;
}

type Draft = { index: number; answers: Record<string, string>; submissionId?: string };

function QuizPlayer({ quiz, draftKey, onComplete }: { quiz: Quiz; draftKey: string; onComplete: (answers: Record<string, string>, submissionId: string) => Promise<void> }) {
  const [draft, setDraft] = useState<Draft>(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(draftKey) ?? "null") as Draft | null;
      if (saved && Number.isInteger(saved.index) && saved.index >= 0 && saved.index < quiz.questions.length && saved.answers) return saved;
    } catch {}
    return { index: 0, answers: {} };
  });
  const [submitted, setSubmitted] = useState(false);
  const submittedRef = useRef(false);
  const [notice, setNotice] = useState("");
  const question = quiz.questions[draft.index];

  function save(next: Draft) {
    setDraft(next);
    try { sessionStorage.setItem(draftKey, JSON.stringify(next)); } catch {}
  }

  async function submit() {
    const missing = quiz.questions.findIndex((item) => !draft.answers[item.id]?.trim());
    if (missing !== -1) { setNotice("Answer each question before submitting."); save({ ...draft, index: missing }); return; }
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitted(true);
    const submissionId = draft.submissionId ?? crypto.randomUUID();
    save({ ...draft, submissionId });
    try { await onComplete(draft.answers, submissionId); }
    catch (error) {
      setNotice(error instanceof Error ? error.message : "The attempt could not be saved. Try again.");
      submittedRef.current = false;
      setSubmitted(false);
    }
  }

  return <><Link className="text-link back-link" href="/practice">All practice</Link><PageHeading title={quiz.title} description={quiz.subject + " · " + quiz.difficulty} />
    <section className="panel quiz-panel"><div className="section-heading"><span className="status-pill">Question {draft.index + 1} of {quiz.questions.length}</span><span>{quiz.questions.filter((item) => draft.answers[item.id]?.trim()).length} answered</span></div>
      <progress max={quiz.questions.length} value={draft.index + 1} aria-label="Quiz position" />
      <fieldset className="quiz-question" disabled={submitted || !!draft.submissionId}><legend>{question.prompt}</legend>
        {question.options ? question.options.map((option, index) => <label className="option" key={option}><input name={"question-" + question.id} type="radio" checked={draft.answers[question.id] === option} onChange={() => { setNotice(""); save({ ...draft, answers: { ...draft.answers, [question.id]: option } }); }} /><span>{String.fromCharCode(65 + index)}. {option}</span></label>) :
          <label>Your answer<textarea rows={question.subjective ? 5 : 2} value={draft.answers[question.id] ?? ""} maxLength={2500} onChange={(event) => { setNotice(""); save({ ...draft, answers: { ...draft.answers, [question.id]: event.target.value } }); }} /></label>}
      </fieldset>
      {notice && <p className="notice warning" role="alert">{notice}</p>}
      <div className="actions"><button className="button secondary" disabled={draft.index === 0 || submitted} onClick={() => save({ ...draft, index: draft.index - 1 })}>Previous</button>
        {draft.index < quiz.questions.length - 1 ? <button className="button primary" onClick={() => save({ ...draft, index: draft.index + 1 })}>Next question</button> : <button className="button primary" disabled={submitted} onClick={submit}>{submitted ? "Saving…" : "Submit quiz"}</button>}</div>
    </section>
  </>;
}

function Results({ attempt, retry }: { attempt: Attempt; retry: string }) {
  return <><Link className="text-link back-link" href="/practice">All practice</Link><PageHeading title="Quiz results" description={attempt.title + " · " + dateLabel(attempt.date)} />
    <section className="panel result-summary"><span className="feature-icon mint"><CheckCircle2 size={23}/></span><div><h2>{attempt.graded ? percent(attempt.correct, attempt.graded) + "%" : "Ready for self-review"}</h2><p>{attempt.graded ? attempt.correct + " of " + attempt.graded + " objective answers correct. " : ""}{attempt.quiz.questions.some((item) => item.subjective) ? "Compare written answers with the source excerpt." : "Attempt saved."}</p></div><Link className="button secondary" href={retry}><RotateCcw size={17}/>Try again</Link></section>
    <section className="panel spaced"><h2>Answer review</h2><ol className="review-list">{attempt.quiz.questions.map((question) => {
      const response = attempt.responses[question.id] ?? "";
      const correct = matches(response, question.answer);
      return <li key={question.id}><div className="section-heading"><strong>{question.prompt}</strong><span className={"status-pill " + (question.subjective ? "" : correct ? "good" : "bad")}>{question.subjective ? "Self-review" : correct ? "Correct" : "Incorrect"}</span></div><p>Your answer · {response}</p><p>{question.subjective ? "Source answer" : "Correct answer"} · {question.answer}</p><p>{question.explanation}</p>{question.page && <details><summary>Source · page {question.page}</summary><blockquote>{question.excerpt}</blockquote></details>}</li>;
    })}</ol></section>
  </>;
}

