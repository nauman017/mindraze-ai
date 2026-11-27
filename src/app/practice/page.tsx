"use client";

import Link from "next/link";
import { Suspense, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, ClipboardList, RotateCcw } from "lucide-react";
import { Empty, PageHeading, SubjectIcon } from "@/components/ui";
import { useWorkspace } from "@/components/workspace";
import { TopicPractice, topicQuizPath } from "@/components/topic-practice";
import { RevisionPractice } from "@/components/revision-practice";
import { StudyInline } from "@/components/tutor-markdown";
import { curriculumQuizzes as quizzes } from "@/lib/curriculum";
import { gradeAnswer as matches } from "@/lib/personalization";
import { nativeBackend, studyRequest } from "@/lib/services";
import { hasPunjabExamScope, punjabExamYear } from "@/lib/punjab-exams";
import { dateLabel, percent, recommendations, type Attempt, type Grade, type Quiz } from "@/lib/study";

export default function PracticePage() {
  return <Suspense fallback={<p>Loading practice…</p>}><Practice /></Suspense>;
}

function Practice() {
  const query = useSearchParams();
  const router = useRouter();
  const { user, workspace, update, token, syncing, catalog } = useWorkspace();
  const setId = query.get("set");
  const quizId = query.get("quiz");
  const attemptId = query.get("attempt");
  const studySet = workspace.sets.find((set) => set.id === setId && set.format !== "Revision notes");
  const fromNotes: Quiz | undefined = studySet && { id: "notes-" + studySet.id, title: studySet.title, subject: studySet.subject, topic: "Source review", difficulty: studySet.difficulty, questions: studySet.questions };
  const quiz = fromNotes ?? quizzes.find((item) => item.id === quizId);
  const attempt = workspace.attempts.find((item) => item.id === attemptId);
  const draftKey = "mindraze.quiz." + user?.id + "." + quiz?.id;
  const buildId = query.get("build");
  if (query.get("review") === "1") return <><Link className="text-link back-link" href="/practice">All practice</Link><PageHeading title="Revision queue" description="Review questions from your recent quizzes." /><RevisionPractice /></>;
  if (buildId) {
    if (syncing) return <p aria-busy="true">Loading your courses…</p>;
    const course = catalog.find((item) => item.id === buildId && item.status === "published" && item.textbook);
    if (!course) return <Empty title="Course unavailable" action={<Link className="button primary" href="/practice">Find a quiz</Link>}>Choose a published course to build a quiz.</Empty>;
    const prior = workspace.attempts.find((item) => item.id === query.get("retake") && item.quizId.startsWith("topic-") && item.subject === course.subject && (!item.quiz.grade || item.quiz.grade === course.grade));
    const chapter = course.chapters.find((item) => item.id === query.get("chapter"));
    const topic = query.get("topic");
    const initialTargets = (prior?.quiz.selection ?? (chapter ? [{ chapterId: chapter.id, ...(topic && chapter.topics?.includes(topic) ? { topic } : {}) }] : [])).filter((target) =>
      course.chapters.some((item) => item.id === target.chapterId && (!target.topic || item.topics?.includes(target.topic))));
    return <><Link className="text-link back-link" href="/practice">All practice</Link><PageHeading title="Build a quiz" description={course.grade + " · " + course.subject} />
      <TopicPractice key={query.toString()} course={course} initialTargets={initialTargets} prior={prior} initialExamFocus={query.get("exam") === String(punjabExamYear) && hasPunjabExamScope(course)} />
    </>;
  }

  if (attempt) {
    let retry = attempt.quizId.startsWith("notes-") ? "/practice?set=" + attempt.quizId.slice(6) : "/practice?quiz=" + attempt.quizId;
    if (attempt.quizId.startsWith("topic-")) {
      const grade = attempt.quiz.grade ?? workspace.profile.grade;
      const course = catalog.find((item) => item.status === "published" && item.textbook && item.subject === attempt.subject && item.grade === grade);
      const chapter = course?.chapters.find((item) => item.id === attempt.quiz.chapterId)
        ?? course?.chapters.find((item) => item.topic === attempt.topic || item.topics?.includes(attempt.topic));
      retry = course ? topicQuizPath(course, chapter?.id, chapter?.topics?.includes(attempt.topic) ? attempt.topic : undefined, attempt.id) : "/courses";
    }
    return <Results attempt={attempt} retry={retry} />;
  }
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

  const grade = query.get("grade") === "10" ? "Class 10" : query.get("grade") === "9" ? "Class 9" : workspace.profile.grade;
  const subject = query.get("subject") ?? "All";
  const topic = query.get("topic") ?? "";
  return <QuizCatalog key={grade + "/" + subject + "/" + topic} initialSubject={subject} initialTopic={topic} grade={grade} />;
}

function QuizCatalog({ initialSubject, initialTopic, grade }: { initialSubject: string; initialTopic: string; grade: Grade }) {
  const { workspace, catalog } = useWorkspace();
  const courses = catalog.filter((course) => course.status === "published" && course.chapters.some((chapter) => chapter.topics?.length) && course.grade === grade);
  const focused = courses.find((course) => course.subject === initialSubject);
  const notes = workspace.sets.filter((set) => set.format !== "Revision notes");
  const requested = initialTopic && focused?.chapters.find((chapter) => chapter.topic === initialTopic || chapter.topics?.includes(initialTopic));
  const suggested = recommendations(workspace).flatMap((item) => {
    const course = courses.find((course) => course.subject === item.subject && workspace.enrollments.includes(course.id));
    const chapter = course?.chapters.find((chapter) => chapter.topic === item.topic || chapter.topics?.includes(item.topic));
    return course && chapter ? [{ topic: item.topic, course, chapter }] : [];
  })[0];
  const suggestedPath = focused && requested
    ? topicQuizPath(focused, requested.id, requested.topics?.includes(initialTopic) ? initialTopic : undefined)
    : suggested && topicQuizPath(suggested.course, suggested.chapter.id, suggested.chapter.topics?.includes(suggested.topic) ? suggested.topic : undefined);
  return <><PageHeading title="Practice zone" description="Build a quiz from your curriculum or practise with your notes." />
    <section className="panel spaced"><h2>Build a personalized quiz</h2>
      <p>Choose a {grade} course, then select chapters, topics and your question format.</p>
      <div className="actions">{courses.map((course) => <Link key={course.id} className={"button " + (course.id === focused?.id ? "primary" : "secondary")} href={topicQuizPath(course)}>{course.subject}</Link>)}</div>
    </section>
    <section className="panel spaced"><h2>Revision queue</h2><p>Revisit missed questions and schedule another review.</p><Link className="button secondary" href="/practice?review=1">Review missed questions</Link></section>
    {suggestedPath && <section className="panel spaced"><h2>Suggested practice</h2><Link className="button secondary" href={suggestedPath}>Practise {requested ? initialTopic : suggested?.topic}</Link></section>}
    {notes.length > 0 && <section className="spaced"><h2>Quizzes from your notes</h2><div className="grid two">{notes.map((set) => <article className="panel catalog-card" key={set.id}>
      <div className="section-heading"><SubjectIcon subject={set.subject} /><span className="status-pill">{set.difficulty}</span></div>
      <h3>{set.title}</h3><p>{set.subject}</p><p className="meta-line"><ClipboardList size={17} />{set.questions.length} questions</p><Link href={"/practice?set=" + set.id} className="button primary">Start quiz</Link>
    </article>)}</div></section>}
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
      <fieldset className="quiz-question" disabled={submitted || !!draft.submissionId}><legend><StudyInline text={question.prompt} /></legend>
        {question.options ? question.options.map((option, index) => <label className="option" key={option}><input name={"question-" + question.id} type="radio" checked={draft.answers[question.id] === option} onChange={() => { setNotice(""); save({ ...draft, answers: { ...draft.answers, [question.id]: option } }); }} /><span>{String.fromCharCode(65 + index)}. <StudyInline text={option} /></span></label>) :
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
    <section className="panel result-summary"><span className="feature-icon mint"><CheckCircle2 size={23}/></span><div><h2>{attempt.graded ? percent(attempt.correct, attempt.graded) + "%" : "Ready for self-review"}</h2><p>{attempt.graded ? attempt.correct + " of " + attempt.graded + " answers correct. " : ""}{attempt.quiz.format === "short-answer" ? "Short answers marked by AI." : attempt.quiz.questions.some((item) => item.subjective) ? "Compare written answers with the source excerpt." : "Attempt saved."}</p></div><Link className="button secondary" href={retry}><RotateCcw size={17}/>{attempt.quizId.startsWith("topic-") ? "Retake or build another" : "Try again"}</Link></section>
    <section className="panel spaced"><h2>Answer review</h2><ol className="review-list">{attempt.quiz.questions.map((question) => {
      const response = attempt.responses[question.id] ?? "";
      const correct = attempt.correctQuestionIds?.includes(question.id) ?? matches(response, question.answer);
      return <li key={question.id}><div className="section-heading"><strong><StudyInline text={question.prompt} /></strong><span className={"status-pill " + (question.subjective ? "" : correct ? "good" : "bad")}>{question.subjective ? "Self-review" : correct ? "Correct" : "Incorrect"}</span></div><p>Your answer · <StudyInline text={response} /></p><p>{question.subjective ? "Source answer" : "Correct answer"} · <StudyInline text={question.answer} /></p><p><StudyInline text={question.explanation} /></p>{question.page && <details><summary>Source · page {question.page}</summary><blockquote>{question.excerpt}</blockquote></details>}</li>;
    })}</ol></section>
  </>;
}

