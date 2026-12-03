"use client";

import Link from "next/link";
import { useState } from "react";
import { QuizScoreChart, StudyActivityChart } from "@/components/study-charts";
import { Empty, PageHeading, SubjectIcon } from "@/components/ui";
import { useWorkspace } from "@/components/workspace";
import { coursePath, dateLabel, percent, recommendations, subjects, type Attempt, type Subject } from "@/lib/study";
import { studyStreak } from "@/lib/streak";

const historyPageSize = 10;

function quizAverage(attempts: Attempt[]) {
  return attempts.length ? Math.round(attempts.reduce((sum, attempt) => sum + 100 * attempt.correct / attempt.graded, 0) / attempts.length) : null;
}

export default function ProgressPage() {
  const { workspace, catalog, update, today, syncing } = useWorkspace();
  const [subject, setSubject] = useState<Subject | "">("");
  const [historyLimit, setHistoryLimit] = useState(historyPageSize);
  const { week, weeks } = studyStreak(workspace, today);
  const chapters = Object.values(workspace.completed).filter(Boolean);
  const courses = catalog.filter((course) => course.status === "published" && workspace.enrollments.includes(course.id));
  const scored = workspace.attempts.filter((attempt) => attempt.graded > 0);
  const average = quizAverage(scored);
  const shownAttempts = subject ? workspace.attempts.filter((attempt) => attempt.subject === subject) : workspace.attempts;
  const results = subjects.flatMap((name) => {
    const attempts = scored.filter((attempt) => attempt.subject === name);
    return attempts.length ? [{ name, count: attempts.length, average: quizAverage(attempts)! }] : [];
  });
  const weak = recommendations(workspace).filter((item) => !workspace.dismissed.includes(item.subject + "/" + item.topic));

  return <><PageHeading title="My progress" description="Review your study activity and see what to work on next." />
    <div className="progress-metrics" aria-busy={syncing}>
      {[{ title: "Chapters completed", value: chapters.length }, { title: "Quizzes submitted", value: workspace.attempts.length }, { title: "Average quiz score", value: average === null ? "—" : average + "%" }].map(({ title, value }) =>
        <article className="metric" key={title}><p>{title}</p><strong>{syncing ? "—" : value}</strong></article>)}
    </div>
    <div className="progress-chart-grid spaced">
      <section className="panel progress-chart"><h2>Study activity</h2>
        <StudyActivityChart days={week} weeks={weeks} loading={syncing || !today} />
      </section>
      <section className="panel progress-chart">
        <div className="section-heading"><h2>Quiz scores over time</h2>
          <label className="progress-filter"><span className="sr-only">Filter quiz results by subject</span>
            <select value={subject} onChange={(event) => { setSubject(event.target.value as Subject | ""); setHistoryLimit(historyPageSize); }}>
              <option value="">All subjects</option>
              {subjects.filter((name) => workspace.attempts.some((attempt) => attempt.subject === name)).map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
        </div>
        <QuizScoreChart attempts={shownAttempts} loading={syncing} />
      </section>
    </div>
    <div className="dashboard-layout spaced"><div className="dashboard-main">
      <section className="panel"><h2>Course completion</h2>{courses.length > 0 ? courses.map((course) => {
        const done = course.chapters.filter((chapter) => workspace.completed[course.id + "/" + chapter.id]).length;
        return <div className="course-progress" key={course.id}><div className="section-heading"><Link href={coursePath(course)}>{course.subject} · {course.grade}</Link><span>{done} of {course.chapters.length}</span></div><progress max={course.chapters.length || 1} value={done} aria-label={course.subject + " completion"} /></div>;
      }) : syncing ? <p role="status">Loading course progress…</p> : <Empty title="No enrolled courses yet" action={<Link className="button secondary" href="/courses">Browse courses</Link>}>Enroll in a course to see its completion here.</Empty>}</section>
      <section className="panel"><h2>Average scores by subject</h2>
        {syncing ? <p role="status">Loading subject scores…</p> : results.length ? <ul className="subject-score-list">
          {results.map(({ name, count, average }) => <li key={name}><SubjectIcon subject={name} />
            <div><div className="subject-score-label"><h3>{name}</h3><strong>{average}%</strong></div>
              <meter min={0} max={100} value={average} aria-label={name + " average quiz score"} />
              <p>{count} graded {count === 1 ? "quiz" : "quizzes"}</p>
            </div>
          </li>)}
        </ul> : <p>Subject averages appear after you submit a graded quiz.</p>}
      </section>
      <section className="panel progress-history"><div className="section-heading"><h2>Quiz history</h2>{subject && <span className="status-pill">{subject}</span>}</div>
        {syncing ? <p role="status">Loading quiz history…</p> : shownAttempts.length ? <>
          <ul className="history-list">{shownAttempts.slice(0, historyLimit).map((attempt) =>
            <li key={attempt.id}><Link href={"/practice?" + new URLSearchParams({ attempt: attempt.id })}>{attempt.title}</Link><span>{attempt.graded ? percent(attempt.correct, attempt.graded) + "%" : "Self-review"} · {dateLabel(attempt.date)}</span></li>)}</ul>
          {shownAttempts.length > historyPageSize && <div className="history-more"><p role="status">Showing {Math.min(historyLimit, shownAttempts.length)} of {shownAttempts.length}</p>
            {historyLimit < shownAttempts.length && <button type="button" className="button secondary" onClick={() => setHistoryLimit(historyLimit + historyPageSize)}>Show more results</button>}
          </div>}
        </> : <p>Your results appear here after a quiz is submitted.</p>}
      </section>
    </div><aside className="dashboard-rail"><section className="panel recommendation"><h2>Recommended review</h2><Link className="button secondary" href="/practice?review=1">Open revision queue</Link>
      {weak.length ? weak.map((item) => {
        const key = item.subject + "/" + item.topic;
        return <div className="recommendation-item" key={key}><h3>{item.topic}</h3><p>Accuracy across {item.sessions} recent attempts was {percent(item.correct, item.graded)}%.</p><div className="actions"><Link className="button secondary" href={"/practice?" + new URLSearchParams({ subject: item.subject, topic: item.topic })}>Practice {item.subject}</Link><button className="text-link" onClick={() => update((current) => ({ ...current, dismissed: [...current.dismissed, key] }))}>Dismiss</button></div></div>;
      }) : <><p>Review suggestions appear when there are enough recent quiz results to identify a topic worth revisiting.</p><Link className="text-link" href="/practice">Find a quiz</Link></>}
    </section></aside></div>
  </>;
}
