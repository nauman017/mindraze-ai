"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CheckCircle2, ChevronDown, Circle } from "lucide-react";
import { Empty, PageHeading, SubjectIcon, TutorLink } from "./ui";
import { ChapterSolutions } from "./chapter-solutions";
import { TutorMarkdown } from "./tutor-markdown";
import { topicQuizPath } from "./topic-practice";
import { useWorkspace } from "./workspace";
import { curriculumQuizzes } from "@/lib/curriculum";
import { isExcludedFromPunjabExam, pectaaCatalog, punjabExamResources, punjabExamTopics, punjabExamYear } from "@/lib/punjab-exams";
import { courseStartingPoint } from "@/lib/personalization";
import { nativeBackend, studyRequest, syncCourseStartingPoint } from "@/lib/services";
import { chapterSolutionDocuments, type SolutionDocument } from "@/lib/solution-documents";
import { courseConfidence, courseGoals, coursePath, type Chapter, type Course, type CourseStartingPoint, type Subject, type Workspace } from "@/lib/study";

export function CourseDetail({ subject, solutionDocuments = [] }: { subject: Subject; solutionDocuments?: SolutionDocument[] }) {
  const { catalog, workspace, update, token, syncing } = useWorkspace();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editStartingPoint, setEditStartingPoint] = useState(false);
  const [hideExclusions, setHideExclusions] = useState(false);
  const query = useSearchParams();
  const grade = query.get("grade") === "10" ? "Class 10" : query.get("grade") === "9" ? "Class 9" : workspace.profile.grade;
  const editions = catalog.filter((item) => item.subject === subject && item.grade === grade && item.status === "published");
  const requestedCourse = query.get("course");
  const course = requestedCourse ? editions.find((item) => item.id === requestedCourse) : editions[0];
  if (!course) return <Empty title="Course unavailable" action={<Link href="/courses" className="button primary">Browse courses</Link>}>This course is not currently published for {grade}.</Empty>;
  const hasOutline = course.chapters.some((chapter) => chapter.topics?.length);
  const enrolled = workspace.enrollments.includes(course.id);
  const visibleChapters = hideExclusions ? course.chapters.filter((chapter) => !isExcludedFromPunjabExam(course, chapter) && punjabExamTopics(course, chapter).length) : course.chapters;
  const currentChapter = visibleChapters.find((chapter) => chapter.id === query.get("chapter")) ??
    visibleChapters.find((chapter) => !workspace.completed[course.id + "/" + chapter.id]) ?? visibleChapters[0];
  const currentKey = currentChapter && course.id + "/" + currentChapter.id;
  const completed = course.chapters.filter((chapter) => workspace.completed[course.id + "/" + chapter.id]).length;
  const courseId = course.id;
  const startingPoint = workspace.courseStartingPoints?.[courseId];
  const topicParam = query.get("topic");
  const activeSubtopic = currentChapter?.id === query.get("chapter") && topicParam &&
    (hideExclusions ? punjabExamTopics(course, currentChapter) : currentChapter.topics)?.includes(topicParam) ? topicParam : undefined;
  const activeTopic = activeSubtopic ?? currentChapter?.topic;
  const exam = punjabExamResources(course);
  const hasExclusions = course.chapters.some((chapter) => isExcludedFromPunjabExam(course, chapter) || chapter.topics?.some((topic) => isExcludedFromPunjabExam(course, chapter, topic)));
  const chapterUrl = (chapter: Chapter, topic?: string) => {
    const params = new URLSearchParams({ chapter: chapter.id });
    if (topic) params.set("topic", topic);
    return coursePath(course) + "&" + params.toString() + "#course-lesson";
  };

  async function save(chapterId?: string, point?: CourseStartingPoint) {
    setError("");
    if (token) {
      setBusy(true);
      try {
        if (nativeBackend && (!enrolled || chapterId)) {
          const progress = await studyRequest<Pick<Workspace, "enrollments" | "completed">>("courses/update", { courseId, chapterId }, token);
          update((previous) => ({ ...previous, ...progress }));
        }
        if (point) {
          update((previous) => ({
            ...previous,
            enrollments: previous.enrollments.includes(courseId) ? previous.enrollments : [...previous.enrollments, courseId],
            courseStartingPoints: { ...previous.courseStartingPoints, [courseId]: point },
          }));
          setEditStartingPoint(false);
          try { await syncCourseStartingPoint(courseId, point, token); }
          catch { setError("Your starting point was saved here. To retry syncing it to your account, open Update starting point and save again."); }
        } else if (!nativeBackend && chapterId) {
          const date = new Date().toISOString();
          update((previous) => ({ ...previous, completed: { ...previous.completed, [courseId + "/" + chapterId]: date } }));
        }
      } catch (error) { setError(error instanceof Error ? error.message : "Could not save course progress."); }
      finally { setBusy(false); }
    } else if (chapterId) {
      const date = new Date().toISOString();
      update((previous) => ({ ...previous, completed: { ...previous.completed, [courseId + "/" + chapterId]: date } }));
    } else {
      update((previous) => ({
        ...previous,
        enrollments: previous.enrollments.includes(courseId) ? previous.enrollments : [...previous.enrollments, courseId],
        ...(point ? { courseStartingPoints: { ...previous.courseStartingPoints, [courseId]: point } } : {}),
      }));
      if (point) setEditStartingPoint(false);
    }
  }

  function enroll(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const point = courseStartingPoint({ confidence: data.get("confidence"), goal: data.get("goal") });
    if (!point) { setError("Answer both questions to set your starting pace."); return; }
    void save(undefined, point);
  }

  return <><Link className="text-link back-link" href="/courses">All courses</Link>
    <PageHeading title={subject} description={grade + " · " + course.description} action={<SubjectIcon subject={subject} />} />
    <div className="course-summary">
      <div><strong>{enrolled ? "Continue learning" : "Explore this course"}</strong><small>{completed} of {course.chapters.length} chapters completed</small></div>
      {enrolled ? <a className="button primary" href="#course-lesson">Continue to lesson</a> : <a className="button primary" href="#course-check-in">Start course</a>}
    </div>
    {exam && <section className="panel spaced" aria-label="Punjab exam resources">
      <div className="section-heading"><h2>Punjab annual exam {punjabExamYear}</h2><span className="status-pill">{exam.track}</span></div>
      {editions.length > 1 && <div className="actions" aria-label="Textbook track">{editions.map((edition) => <Link key={edition.id} href={coursePath(edition)} aria-current={edition.id === course.id ? "page" : undefined} className={"button " + (edition.id === course.id ? "primary" : "secondary")}>{punjabExamResources(edition)?.track ?? edition.description}</Link>)}</div>}
      <p>Academic session 2026–27. The official notice includes exclusions, the pairing scheme and model papers.</p>
      {exam.regular && <p className="notice warning">This course follows the supplied Matric-Tech textbook. {exam.regular.difference}</p>}
      <div className="actions">
        <a className="button secondary" href={exam.syllabus} target="_blank" rel="noreferrer">Official {exam.track} exam notice</a>
        {exam.textbookLink && <a className="text-link" href={exam.textbookLink} target="_blank" rel="noreferrer">Official textbook</a>}
        {exam.regular && <><a className="text-link" href={exam.regular.syllabus} target="_blank" rel="noreferrer">Regular Matric exam notice</a><a className="text-link" href={exam.regular.regularTextbook} target="_blank" rel="noreferrer">Regular Matric textbook</a></>}
        <a className="text-link" href={pectaaCatalog} target="_blank" rel="noreferrer">PECTAA textbook catalog</a>
      </div>
      {exam.theory.length > 0 && <details className="spaced">
        <summary>2027 topic, exercise and practical exclusions</summary>
        <p>The official pages list deleted topics, numbered questions, and any partial deletions. The chapter filter hides the headings mapped in MindRaze.</p>
        <ul className="clean-list">{exam.theory.map(({ page, href }) => <li key={page}><a href={href} target="_blank" rel="noreferrer">Theory exclusions, PDF page {page}</a></li>)}
          {exam.practical && <li><a href={exam.practical.href} target="_blank" rel="noreferrer">Practical exclusions, PDF page {exam.practical.page}</a></li>}</ul>
        {exam.practical && <><h3>Excluded practicals for {course.grade}</h3><ul>{exam.practical.excluded.map((name) => <li key={name}>{name}</li>)}</ul></>}
      </details>}
    </section>}
    <section aria-labelledby="course-chapters" className="course-outline">
      <div className="section-heading"><h2 id="course-chapters">Chapters</h2><small>Expand a chapter to choose a topic</small></div>
      {hasExclusions && <label className="check"><input type="checkbox" checked={hideExclusions} onChange={(event) => setHideExclusions(event.target.checked)} />Hide confirmed {punjabExamYear} exclusions</label>}
      {visibleChapters.length ? <ol className="course-outline-list">{visibleChapters.map((chapter) => {
        const done = workspace.completed[course.id + "/" + chapter.id];
        const active = chapter.id === currentChapter?.id;
        return <li key={chapter.id}><details open={active || undefined}>
          <summary>{done ? <CheckCircle2 size={18} aria-label="Completed" /> : <Circle size={18} aria-hidden />}<strong>{chapter.title}{isExcludedFromPunjabExam(course, chapter) && <small className="topic-origin">Excluded in {punjabExamYear}</small>}</strong><ChevronDown size={18} aria-hidden /></summary>
          <ul className="course-topic-list">
            <li><Link href={chapterUrl(chapter)} aria-current={active && !activeSubtopic ? "location" : undefined}>Chapter overview</Link></li>
            {(hideExclusions ? punjabExamTopics(course, chapter) : chapter.topics ?? []).map((topic) => <li key={topic}><Link href={chapterUrl(chapter, topic)} aria-current={active && activeSubtopic === topic ? "location" : undefined}>{topic}{isExcludedFromPunjabExam(course, chapter, topic) ? <small className="topic-origin">Excluded in {punjabExamYear}</small> : chapter.suggestedTopics?.includes(topic) && <small className="topic-origin">Study suggestion</small>}</Link>{!!chapter.subtopics?.[topic]?.length && <ul>{chapter.subtopics[topic].map((item) => <li key={item}>{item}</li>)}</ul>}</li>)}
          </ul>
        </details></li>;
      })}</ol> : <p>Chapters will appear here when they are added.</p>}
    </section>

    {(!enrolled || editStartingPoint) && <section id="course-check-in" className="panel lesson-panel">
      <h2>{enrolled ? "Update your starting point" : "Before you enroll"}</h2>
      <p>Choose a starting pace for this subject. Your quiz results will help adjust it as you practise.</p>
      <form className="form-stack" onSubmit={enroll}>
        <label>How comfortable are you with this subject?<select name="confidence" required defaultValue={startingPoint?.confidence ?? ""}><option value="" disabled>Choose an answer</option>{Object.entries(courseConfidence).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <label>What would you most like help with?<select name="goal" required defaultValue={startingPoint?.goal ?? ""}><option value="" disabled>Choose a goal</option>{Object.entries(courseGoals).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <div className="actions"><button className="button primary" disabled={busy || syncing}>{busy || syncing ? "Saving…" : enrolled ? "Save starting point" : "Enroll for free"}</button>
        {enrolled && <button type="button" className="button secondary" onClick={() => setEditStartingPoint(false)}>Cancel</button>}</div>
      </form>
    </section>}
    {error && <p className="notice error" role="alert">{error}</p>}
    {currentChapter && activeTopic && <section id="course-lesson" className="panel lesson-panel">
      <div className="section-heading"><h2>{activeTopic}</h2>{currentKey && workspace.completed[currentKey] && <span className="status-pill">Chapter completed</span>}</div>
      {activeTopic !== currentChapter.title && <p className="meta-line">{currentChapter.title}</p>}
      {enrolled ? <>
        <ChapterLesson key={course.id + "/" + currentChapter.id + "/" + (activeSubtopic ?? "overview") + "/" + hideExclusions + "/" + startingPoint?.confidence + "/" + startingPoint?.goal} chapter={currentChapter} course={course} topic={activeTopic} overview={!activeSubtopic} examFocus={hideExclusions} startingPoint={startingPoint} token={token} />
        <div className="actions">
          {currentKey && !workspace.completed[currentKey] && <button className="button secondary" disabled={busy || syncing} onClick={() => void save(currentChapter.id)}>{busy ? "Saving…" : "Mark chapter complete"}</button>}
          {hasOutline && <Link className="button secondary" href={topicQuizPath(course, undefined, undefined, undefined, hideExclusions)}>Build a course quiz</Link>}
          <Link className="text-link" href={"/solutions?" + new URLSearchParams({ grade: course.grade.slice(6), subject: course.subject, course: course.id, chapter: currentChapter.id, ...(hideExclusions ? { exam: "1" } : {}) })}>Textbook solutions</Link>
          {!editStartingPoint && <button className="text-link" type="button" onClick={() => setEditStartingPoint(true)}>Update starting point</button>}
        </div>
      </> : <p><a href="#course-check-in">Complete the enrollment check-in</a> to open the lesson and track your progress.</p>}
    </section>}
    {currentChapter && enrolled && <ChapterSolutions course={course} chapter={currentChapter} examFocus={hideExclusions} documents={chapterSolutionDocuments(solutionDocuments, course.id, currentChapter.id)} />}
  </>;
}

function ChapterLesson({ chapter, course, topic, overview, examFocus, startingPoint, token }: { chapter: Chapter; course: Course; topic: string; overview: boolean; examFocus: boolean; startingPoint?: CourseStartingPoint; token: string }) {
  const [results, setResults] = useState<Record<string, { text: string; difficulty?: string }>>({});
  const [pace, setPace] = useState("Auto");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lesson = results[pace];
  const hasOutline = Boolean(chapter.topics?.length);
  const hasPractice = curriculumQuizzes.some((quiz) => quiz.subject === course.subject && quiz.grade === course.grade && quiz.topic === topic);
  const practiceUrl = "/practice?" + new URLSearchParams({ subject: course.subject, grade: course.grade.slice(6), topic }).toString();
  async function openLesson() {
    setBusy(true);
    setError("");
    try {
      const result = await studyRequest<{ text: string; personalization?: { difficulty: string } }>("tutor", {
        mode: "lesson", courseId: course.id, chapterId: chapter.id, subject: course.subject, grade: course.grade, topic, overview, examFocus, startingPoint, lessonPace: pace,
      }, token);
      setResults((current) => ({ ...current, [pace]: { text: result.text, difficulty: result.personalization?.difficulty } }));
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Could not open this lesson."); }
    finally { setBusy(false); }
  }
  return <div className="form-stack course-reading">
    {isExcludedFromPunjabExam(course, chapter, topic) && <p className="notice warning">Textbook study only for the {punjabExamYear} exam. PECTAA lists this material as excluded.</p>}
    {chapter.suggestedTopics?.includes(topic) && <p className="meta-line">Suggested study topic</p>}
    {course.textbook && <p className="meta-line">Textbook reference{chapter.textbookPage ? ` · page ${chapter.textbookPage}` : ""} · {chapter.textbookSource ?? course.textbook}</p>}
    {chapter.lesson && <div className="lesson-text"><TutorMarkdown text={chapter.lesson} /></div>}
    {chapter.images?.length ? <div className="lesson-images">{chapter.images.map((image, index) => <img key={index} src={image} alt={chapter.title + " figure " + (index + 1)} />)}</div> : null}
    {hasOutline && nativeBackend && token && <div className="filter-bar">
      <label>Lesson pace<select value={pace} disabled={busy} onChange={(event) => { setPace(event.target.value); setError(""); }}>
        <option value="Auto">Recommended for me</option><option value="Basic">Step by step</option><option value="Standard">Guided practice</option><option value="Challenging">Go deeper</option>
      </select></label>
    </div>}
    <div className="actions">
      {hasOutline && (nativeBackend && token ? <button className="button primary" disabled={busy || !!lesson} onClick={() => void openLesson()}>{busy ? "Preparing lesson…" : lesson ? "Lesson ready" : "Open personalized lesson"}</button> : <Link className="button secondary" href="/login">Sign in for personalized lessons</Link>)}
      {hasOutline ? <Link className="button secondary" href={topicQuizPath(course, chapter.id, overview ? undefined : topic, undefined, examFocus)}>{overview ? "Quiz this chapter" : "Quiz this topic"}</Link> : hasPractice && <Link className="button secondary" href={practiceUrl}>Practise this topic</Link>}
      <TutorLink exercise={Boolean(course.textbook)} subject={course.subject} topic={topic} grade={course.grade} courseId={course.id} chapterId={hasOutline ? chapter.id : undefined} />
    </div>
    {error && <p className="notice error" role="alert">{error}</p>}
    {lesson && <div className="lesson-text"><p className="meta-line">AI lesson{lesson.difficulty ? ` · ${lesson.difficulty}` : ""}</p><TutorMarkdown text={lesson.text} /></div>}
  </div>;
}
