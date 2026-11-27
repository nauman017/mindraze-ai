"use client";

import Link from "next/link";
import { BarChart3, BookOpen, ClipboardList } from "lucide-react";
import { Empty, PageHeading } from "@/components/ui";
import { useWorkspace } from "@/components/workspace";
import { coursePath, dateLabel, percent, recommendations } from "@/lib/study";

export default function ProgressPage() {
  const { workspace, catalog, update, today } = useWorkspace();
  const chapters = Object.values(workspace.completed);
  const courses = catalog.filter((course) => course.status === "published" && workspace.enrollments.includes(course.id));
  const scored = workspace.attempts.filter((attempt) => attempt.graded);
  const average = scored.length ? Math.round(scored.reduce((sum, attempt) => sum + percent(attempt.correct, attempt.graded), 0) / scored.length) : null;
  const weak = recommendations(workspace).filter((item) => !workspace.dismissed.includes(item.subject + "/" + item.topic));
  const events = [...chapters, ...workspace.attempts.map((attempt) => attempt.date)];
  const days = today ? Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setDate(date.getDate() - (6 - index));
    return {
      id: date.toDateString(),
      label: date.toLocaleDateString("en", { weekday: "short" }),
      count: events.filter((event) => new Date(event).toDateString() === date.toDateString()).length,
    };
  }) : [];
  const max = Math.max(1, ...days.map((day) => day.count));

  return <><PageHeading title="My progress" description="Review your study activity and see what to work on next." />
    <div className="grid three">
      {[{ title: "Chapters completed", value: chapters.length, Icon: BookOpen }, { title: "Quiz attempts", value: workspace.attempts.length, Icon: ClipboardList }, { title: "Average quiz score", value: average === null ? "—" : average + "%", Icon: BarChart3 }].map(({ title, value, Icon }) =>
        <article className="panel metric" key={title}><span className="feature-icon"><Icon size={20}/></span><div><p>{title}</p><strong>{value}</strong></div></article>)}
    </div>
    <div className="dashboard-layout spaced"><div className="dashboard-main">
      <section className="panel"><h2>Last seven days</h2><p>Chapters completed and quizzes submitted.</p><ul className="weekly-chart" aria-label="Study activity by day">{days.map((day) =>
        <li key={day.id}><span className="bar-track"><span style={{ height: day.count / max * 100 + "%" }} /></span><strong>{day.count}</strong><small>{day.label}</small></li>)}</ul></section>
      <section className="panel"><h2>Course completion</h2>{courses.length > 0 ? courses.map((course) => {
        const done = course.chapters.filter((chapter) => workspace.completed[course.id + "/" + chapter.id]).length;
        return <div className="course-progress" key={course.id}><div className="section-heading"><Link href={coursePath(course)}>{course.subject} · {course.grade}</Link><span>{done} of {course.chapters.length}</span></div><progress max={course.chapters.length || 1} value={done} aria-label={course.subject + " completion"} /></div>;
      }) : <Empty title="No enrolled courses yet" action={<Link className="button secondary" href="/courses">Browse courses</Link>}>Enroll in a course to see its completion here.</Empty>}</section>
      <section className="panel"><h2>Quiz history</h2>{workspace.attempts.length ? <ul className="history-list">{workspace.attempts.map((attempt) => <li key={attempt.id}><Link href={"/practice?attempt=" + attempt.id}>{attempt.title}</Link><span>{attempt.graded ? percent(attempt.correct, attempt.graded) + "%" : "Self-review"} · {dateLabel(attempt.date)}</span></li>)}</ul> : <p>Your results appear here after a quiz is submitted.</p>}</section>
    </div><aside className="dashboard-rail"><section className="panel recommendation"><h2>Recommended review</h2><Link className="button secondary" href="/practice?review=1">Open revision queue</Link>
      {weak.length ? weak.map((item) => {
        const key = item.subject + "/" + item.topic;
        return <div className="recommendation-item" key={key}><h3>{item.topic}</h3><p>Accuracy across {item.sessions} recent attempts was {percent(item.correct, item.graded)}%.</p><div className="actions"><Link className="button secondary" href={"/practice?" + new URLSearchParams({ subject: item.subject, topic: item.topic })}>Practice {item.subject}</Link><button className="text-link" onClick={() => update((current) => ({ ...current, dismissed: [...current.dismissed, key] }))}>Dismiss</button></div></div>;
      }) : <><p>Review suggestions appear when there are enough recent quiz results to identify a topic worth revisiting.</p><Link className="text-link" href="/practice">Find a quiz</Link></>}
    </section></aside></div>
  </>;
}
