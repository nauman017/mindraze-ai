"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { CheckCircle2, Circle } from "lucide-react";
import { Empty, PageHeading, SubjectIcon, TutorLink } from "./ui";
import { useWorkspace } from "./workspace";
import { nativeBackend, studyRequest } from "@/lib/services";
import { coursePath, type Subject, type Workspace } from "@/lib/study";

export function CourseDetail({ subject }: { subject: Subject }) {
  const { catalog, workspace, update, token, syncing } = useWorkspace();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const query = useSearchParams();
  const grade = query.get("grade") === "10" ? "Class 10" : query.get("grade") === "9" ? "Class 9" : workspace.profile.grade;
  const course = catalog.find((item) => item.subject === subject && item.grade === grade && item.status === "published");
  if (!course) return <Empty title="Course unavailable" action={<Link href="/courses" className="button primary">Browse courses</Link>}>This course is not currently published for {grade}.</Empty>;
  const enrolled = workspace.enrollments.includes(course.id);
  const currentChapter = course.chapters.find((chapter) => chapter.id === query.get("chapter")) ??
    course.chapters.find((chapter) => !workspace.completed[course.id + "/" + chapter.id]) ?? course.chapters[0];
  const currentKey = currentChapter && course.id + "/" + currentChapter.id;
  const completed = course.chapters.filter((chapter) => workspace.completed[course.id + "/" + chapter.id]).length;
  const courseId = course.id;

  async function save(chapterId?: string) {
    setError("");
    if (nativeBackend && token) {
      setBusy(true);
      try {
        const changes = await studyRequest<Pick<Workspace, "enrollments" | "completed">>("courses/update", { courseId, chapterId }, token);
        update((previous) => ({ ...previous, ...changes }));
      } catch (error) { setError(error instanceof Error ? error.message : "Could not save course progress."); }
      finally { setBusy(false); }
    } else if (chapterId) {
      const date = new Date().toISOString();
      update((previous) => ({ ...previous, completed: { ...previous.completed, [courseId + "/" + chapterId]: date } }));
    } else update((previous) => previous.enrollments.includes(courseId) ? previous : { ...previous, enrollments: [...previous.enrollments, courseId] });
  }

  return <><Link className="text-link back-link" href="/courses">All courses</Link>
    <PageHeading title={subject} description={grade + " · " + course.description} action={<SubjectIcon subject={subject} />} />
    {error && <p className="notice error" role="alert">{error}</p>}
    <div className="dashboard-layout"><section className="panel"><div className="section-heading"><h2>Chapters</h2><span className="status-pill">{completed} / {course.chapters.length} complete</span></div>
      {course.chapters.length ? <ol className="chapter-list">{course.chapters.map((chapter) => {
        const done = workspace.completed[course.id + "/" + chapter.id];
        return <li key={chapter.id}><Link href={coursePath(course) + "&chapter=" + chapter.id} aria-current={chapter.id === currentChapter?.id ? "true" : undefined}>
          {done ? <CheckCircle2 size={20} /> : <Circle size={20} />}<span><strong>{chapter.title}</strong><small>{chapter.topic}{done && " · Completed"}</small></span>
        </Link></li>;
      })}</ol> : <p>Chapters will appear here when they are added.</p>}
    </section>
    <aside className="dashboard-rail"><section className="panel"><div className="section-heading"><h2>Course access</h2><span className="status-pill">{enrolled ? "Enrolled" : "Free"}</span></div>
      {enrolled ? <p>Your chapter progress is tracked as you finish each lesson.</p> : <button className="button primary" disabled={busy || syncing} onClick={() => void save()}>{busy || syncing ? "Checking enrollment…" : "Enroll for free"}</button>}
      <Link className="text-link" href="/subscription">View plans</Link>
    </section></aside></div>
    {currentChapter && <section className="panel lesson-panel"><div className="section-heading"><h2>{currentChapter.title}</h2>{currentKey && workspace.completed[currentKey] && <span className="status-pill">Completed</span>}</div><p className="objective">{currentChapter.objective}</p>
      {enrolled ? <><p className="lesson-text">{currentChapter.lesson}</p><div className="actions"><TutorLink subject={subject} topic={currentChapter.topic} grade={grade} />
        {currentKey && !workspace.completed[currentKey] && <button className="button primary" disabled={busy || syncing} onClick={() => void save(currentChapter.id)}>{busy ? "Saving…" : "Mark chapter complete"}</button>}
      </div></> : <p>Enroll to open this lesson and save your progress.</p>}
    </section>}
  </>;
}
