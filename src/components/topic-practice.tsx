"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useWorkspace } from "./workspace";
import { StudyInline } from "./tutor-markdown";
import { nativeBackend, studyRequest } from "@/lib/services";
import { hasPunjabExamScope, isExcludedFromPunjabExam, punjabExamResources, punjabExamTopics, punjabExamYear } from "@/lib/punjab-exams";
import { quizLimits, type QuizFormat, type QuizTarget } from "@/lib/quiz-builder";
import { coursePath, type Attempt, type Course } from "@/lib/study";

type LiveQuiz = { ticket: string; submissionId: string; quiz: { id: string; title: string; difficulty: string; examYear?: number; format?: QuizFormat; questions: { id: string; prompt: string; options?: string[] }[] } };
type QuizDraft = { current: LiveQuiz; answers: Record<string, string>; index: number; startedAt: number; targets: QuizTarget[]; format: QuizFormat; count?: number; examFocus: boolean };

function readDraft(key: string): QuizDraft | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "null") as QuizDraft | null;
    if (saved?.current?.ticket && typeof saved.startedAt === "number" && Date.now() - saved.startedAt < 86_400_000 &&
      Number.isInteger(saved.index) && saved.current.quiz.questions[saved.index] && saved.answers && Array.isArray(saved.targets)) return saved;
  } catch {}
}

export function topicQuizPath(course: Course, chapterId?: string, topic?: string, retake?: string, examFocus = false) {
  const params = new URLSearchParams({ build: course.id });
  if (chapterId) params.set("chapter", chapterId);
  if (topic) params.set("topic", topic);
  if (retake) params.set("retake", retake);
  if (examFocus) params.set("exam", String(punjabExamYear));
  return "/practice?" + params.toString();
}

export function TopicPractice({ course, initialTargets, prior, initialExamFocus = false }: { course: Course; initialTargets: QuizTarget[]; prior?: Attempt; initialExamFocus?: boolean }) {
  const { user, token, update, workspace } = useWorkspace();
  const draftKey = "mindraze.topic-draft." + user?.id + "." + course.id;
  const [draft] = useState(() => readDraft(draftKey));
  const [targets, setTargets] = useState(draft?.targets ?? initialTargets);
  const [format, setFormat] = useState<QuizFormat>(draft?.format ?? prior?.quiz.format ?? "mcq");
  const [count, setCount] = useState<number | undefined>(draft ? draft.count : prior?.quiz.questions.length);
  const [examFocus, setExamFocus] = useState(draft?.examFocus ?? (initialExamFocus || prior?.quiz.examYear === punjabExamYear));
  const [startedAt, setStartedAt] = useState(draft?.startedAt ?? 0);
  const [current, setCurrent] = useState<LiveQuiz | undefined>(draft?.current);
  const [result, setResult] = useState<Attempt>();
  const [answers, setAnswers] = useState<Record<string, string>>(draft?.answers ?? {});
  const [index, setIndex] = useState(draft?.index ?? 0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const limits = quizLimits(format, targets);
  const amount = count ?? limits.minimum;
  const ready = targets.length > 0 && Number.isInteger(amount) && amount >= limits.minimum && amount <= limits.maximum;
  const question = current?.quiz.questions[index];
  const answered = Object.values(answers).filter((value) => value.trim()).length;
  const exam = hasPunjabExamScope(course) ? punjabExamResources(course) : null;

  useEffect(() => {
    if (!current || result || !user) return;
    try { localStorage.setItem(draftKey, JSON.stringify({ current, answers, index, startedAt, targets, format, count, examFocus })); } catch {}
  }, [current, result, user, draftKey, answers, index, startedAt, targets, format, count, examFocus]);

  function clearDraft() {
    try { localStorage.removeItem(draftKey); } catch {}
  }

  function changeExamFocus(enabled: boolean) {
    setExamFocus(enabled);
    setCount(undefined);
    if (enabled) setTargets((previous) => previous.filter(({ chapterId, topic }) => {
      const chapter = course.chapters.find((item) => item.id === chapterId);
      if (!chapter || isExcludedFromPunjabExam(course, chapter, topic)) return false;
      const allowed = punjabExamTopics(course, chapter);
      return topic ? allowed.includes(topic) : allowed.length > 0;
    }));
  }

  function toggle(target: QuizTarget) {
    setNotice("");
    setCount(undefined);
    setTargets((previous) => previous.some((item) => item.chapterId === target.chapterId && item.topic === target.topic)
      ? previous.filter((item) => item.chapterId !== target.chapterId || item.topic !== target.topic)
      : [...previous.filter((item) => item.chapterId !== target.chapterId || (item.topic !== undefined && target.topic !== undefined)), target]);
  }

  async function start(attemptId?: string) {
    if (busy || (!attemptId && !ready)) return;
    setBusy(true);
    setNotice("");
    try {
      const next = attemptId
        ? await studyRequest<LiveQuiz>("practice/retake-topic", { attemptId }, token)
        : await studyRequest<LiveQuiz>("practice/generate-topic", {
          subject: course.subject, grade: course.grade, courseId: course.id, selection: targets, format, count: amount, ...(examFocus ? { examYear: punjabExamYear } : {}),
          startingPoint: workspace.courseStartingPoints?.[course.id],
        }, token);
      setCurrent(next);
      setStartedAt(Date.now());
      setAnswers({});
      setIndex(0);
      setResult(undefined);
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not prepare this quiz."); }
    finally { setBusy(false); }
  }

  async function submit() {
    if (!current || busy || answered !== current.quiz.questions.length) return;
    setBusy(true);
    setNotice("");
    try {
      const { attempt } = await studyRequest<{ attempt: Attempt }>("practice/submit", {
        quizId: current.quiz.id, ticket: current.ticket, submissionId: current.submissionId, responses: answers,
      }, token);
      update((data) => ({ ...data, attempts: [attempt, ...data.attempts.filter((item) => item.id !== attempt.id)] }));
      clearDraft();
      setResult(attempt);
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not submit this quiz."); }
    finally { setBusy(false); }
  }

  if (!nativeBackend || !token) return <section className="panel"><h2>Sign in to build a quiz</h2><Link className="button primary" href="/login">Sign in</Link></section>;
  if (!workspace.enrollments.includes(course.id) && !prior) return <section className="panel"><h2>Enroll to build quizzes</h2><Link className="button primary" href={coursePath(course)}>Open course</Link></section>;

  return <div className="quiz-builder">
    <Link className="text-link" href={coursePath(course)}>Back to {course.subject}</Link>
    {notice && <p role="alert" className="notice error">{notice}</p>}
    {result ? <section className="panel form-stack" aria-busy={busy}>
      <h2>Quiz complete</h2>
      <p role="status"><strong>{result.correct} of {result.graded} correct</strong>{result.quiz.format === "short-answer" && " · AI marked"}</p>
      <div className="actions">
        <Link className="button primary" href={"/practice?attempt=" + result.id}>Review answers</Link>
        <button className="button secondary" type="button" disabled={busy} onClick={() => void start(result.id)}>Retake same quiz</button>
        {workspace.enrollments.includes(course.id) && <button className="button secondary" type="button" disabled={busy || !ready} onClick={() => void start()}>Generate fresh quiz</button>}
        <button className="text-link" type="button" disabled={busy} onClick={() => { setCurrent(undefined); setResult(undefined); setNotice(""); }}>Edit quiz setup</button>
      </div>
      {busy && <p role="status">Preparing quiz…</p>}
    </section> : current && question ? <section className="panel form-stack" aria-busy={busy}>
      <div className="section-heading"><h2>{current.quiz.title}</h2><span className="status-pill">{current.quiz.examYear ? current.quiz.examYear + " exam focus" : current.quiz.difficulty}</span></div>
      <p>Question {index + 1} of {current.quiz.questions.length} · {answered} answered</p>
      <progress value={answered} max={current.quiz.questions.length} aria-label="Questions answered" />
      <fieldset key={question.id} disabled={busy} className="quiz-question">
        <legend><StudyInline text={question.prompt} /></legend>
        {question.options ? question.options.map((option) => <label className="option" key={option}>
          <input type="radio" name={question.id} checked={answers[question.id] === option} onChange={() => setAnswers((value) => ({ ...value, [question.id]: option }))} /><span><StudyInline text={option} /></span>
        </label>) : <label>Your short answer<textarea rows={5} maxLength={1200} value={answers[question.id] ?? ""} onChange={(event) => setAnswers((value) => ({ ...value, [question.id]: event.target.value }))} /></label>}
      </fieldset>
      <div className="actions">
        <button className="button secondary" type="button" disabled={!index || busy} onClick={() => setIndex(index - 1)}>Previous</button>
        {index + 1 < current.quiz.questions.length
          ? <button className="button primary" type="button" disabled={busy} onClick={() => setIndex(index + 1)}>Next question</button>
          : <button className="button primary" type="button" disabled={busy || answered !== current.quiz.questions.length} onClick={() => void submit()}>{busy ? "Scoring…" : "Submit quiz"}</button>}
      </div>
      <button className="text-link" type="button" disabled={busy} onClick={() => {
        if (!window.confirm("Discard this unfinished quiz and its answers?")) return;
        clearDraft(); setCurrent(undefined); setNotice("");
      }}>Discard draft</button>
      {index + 1 === current.quiz.questions.length && answered < current.quiz.questions.length && <button className="text-link" type="button" onClick={() => setIndex(current.quiz.questions.findIndex((item) => !answers[item.id]?.trim()))}>Go to first unanswered question</button>}
    </section> : <form className="quiz-setup" aria-busy={busy} onSubmit={(event) => { event.preventDefault(); void start(); }}>
      <section className="panel form-stack">
        <h2>Choose chapters or topics</h2>
        <p>Expand a chapter to choose its individual topics. Selecting a whole chapter includes its topics.</p>
        <div className="quiz-scope-list">
          {course.chapters.filter((chapter) => !examFocus || (!isExcludedFromPunjabExam(course, chapter) && punjabExamTopics(course, chapter).length)).map((chapter) => {
            const whole = targets.some((target) => target.chapterId === chapter.id && target.topic === undefined);
            return <details key={chapter.id} open={initialTargets.some((target) => target.chapterId === chapter.id) || undefined}>
              <summary>{chapter.title}{isExcludedFromPunjabExam(course, chapter) && <small className="topic-origin">Outside the {punjabExamYear} exam</small>}</summary>
              <label className="check"><input type="checkbox" checked={whole} disabled={busy} onChange={() => toggle({ chapterId: chapter.id })} />Whole chapter</label>
              {(examFocus ? punjabExamTopics(course, chapter) : chapter.topics ?? []).map((topic) => <label key={topic} className="check"><input type="checkbox" disabled={busy || whole} checked={whole || targets.some((target) => target.chapterId === chapter.id && target.topic === topic)} onChange={() => toggle({ chapterId: chapter.id, topic })} /><span>{topic}{chapter.suggestedTopics?.includes(topic) && <small className="topic-origin">Study suggestion</small>}{isExcludedFromPunjabExam(course, chapter, topic) && <small className="topic-origin">Outside the {punjabExamYear} exam</small>}</span></label>)}
            </details>;
          })}
        </div>
      </section>
      <section className="panel form-stack">
        <h2>Quiz options</h2>
        {exam && <><label className="check"><input type="checkbox" checked={examFocus} disabled={busy} onChange={(event) => changeExamFocus(event.target.checked)} />Punjab Board {punjabExamYear} exam focus</label>
          {examFocus && <p className="meta-line">Filters recorded exclusions. <a href={exam.syllabus} target="_blank" rel="noreferrer">Check the official PECTAA notice</a> for complete exam scope.</p>}</>}
        <label>Question type<select value={format} disabled={busy} onChange={(event) => { setFormat(event.target.value as QuizFormat); setCount(undefined); }}><option value="mcq">Multiple choice</option><option value="short-answer">Short answer (AI marked)</option></select></label>
        <label>Question count<input type="number" min={limits.minimum} max={limits.maximum} required disabled={busy} value={amount || ""} onChange={(event) => setCount(Number(event.target.value))} /></label>
        <p role="status">{targets.length ? `${targets.length} selected · ${limits.minimum > limits.maximum ? "Choose fewer sections for this format" : `${limits.minimum}–${limits.maximum} questions allowed`}` : "Select at least one chapter or topic."}</p>
        {busy && <p role="status">Preparing your quiz. Larger quizzes can take longer.</p>}
        <button className="button primary" disabled={busy || !ready || !workspace.enrollments.includes(course.id)}>{busy ? "Preparing quiz…" : "Generate quiz"}</button>
        {prior && <button className="button secondary" type="button" disabled={busy} onClick={() => void start(prior.id)}>Retake same quiz</button>}
      </section>
    </form>}
  </div>;
}
