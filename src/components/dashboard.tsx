"use client";

import Link from "next/link";
import { StudyPlans } from "./study-plans";
import { ArrowRight, BrainCircuit, FileText, Flame, ListChecks } from "lucide-react";
import { coursePath, percent, recommendations } from "@/lib/study";
import { Empty, SubjectIcon } from "./ui";
import { useWorkspace } from "./workspace";
import { studyStreak } from "@/lib/streak";
import { QuizScoreChart, StudyActivityChart } from "./study-charts";

export function Dashboard() {
  const { catalog, workspace, today, syncing } = useWorkspace();
  const streak = studyStreak(workspace, today);
  const courses = catalog.filter((course) => course.status === "published" && workspace.enrollments.includes(course.id))
    .sort((first, second) => Number(second.grade === workspace.profile.grade) - Number(first.grade === workspace.profile.grade));
  const nextCourse = courses.find((course) => course.chapters.some((chapter) => !workspace.completed[course.id + "/" + chapter.id]));
  const next = nextCourse?.chapters.find((chapter) => !workspace.completed[nextCourse.id + "/" + chapter.id]);
  const lessonTitle = next?.title ?? (syncing ? "Finding your next lesson…" : courses.length ? "All enrolled chapters complete" : "Choose your first course");
  const lessonDescription = next?.objective ?? (syncing ? "Loading your saved course progress." : courses.length
    ? "Review what you’ve learned with a quiz, or explore another Punjab Board course."
    : "Browse your Punjab Board subjects and start with a chapter you want to understand better.");
  const recommended = recommendations(workspace).find((item) => !workspace.dismissed.includes(item.subject + "/" + item.topic));
  const finished = nextCourse?.chapters.filter((chapter) => workspace.completed[nextCourse.id + "/" + chapter.id]).length ?? 0;
  const total = nextCourse?.chapters.length ?? 0;

  return <>
    <div className="dashboard-intro"><div><h1>Study overview</h1><p>Continue a lesson, work from your notes, or try a quiz.</p></div><span className="status-pill">{workspace.profile.grade}</span></div>
    <div className="dashboard-opening">
      <section className="dashboard-hero dashboard-resume">
        <div className="hero-copy"><h2>{lessonTitle}</h2><p>{lessonDescription}</p><Link className="button primary" href={nextCourse && next ? coursePath(nextCourse) + "&chapter=" + next.id : "/courses"}>{next ? "Continue lesson" : "Explore courses"}<ArrowRight size={17} aria-hidden /></Link></div>
        {total > 0 && <div className="dashboard-completion"><span>{nextCourse?.subject}</span><strong>{finished} of {total} chapters</strong><progress max={total} value={finished} aria-label="Course progress" /></div>}
      </section>
      <section className="panel dashboard-week">
        <div className="section-heading"><h2>This week</h2><Link href="/progress">My progress</Link></div>
        <p className="streak-count"><Flame size={18} aria-hidden />{syncing || !today ? "Loading streak…" : <><strong>{streak.current} {streak.current === 1 ? "day" : "days"}</strong> streak{streak.studiedToday && <span> · Studied today</span>}</>}</p>
        <StudyActivityChart days={streak.week} loading={syncing || !today} />
        {!syncing && today && !streak.week.some(({ active }) => active) && <p>Finish a chapter or submit a quiz to start a streak.</p>}
      </section>
    </div>
    <dl className="progress-metrics dashboard-totals" aria-label="All-time study totals" aria-busy={syncing}>
      {[
        ["Courses enrolled", workspace.enrollments.length],
        ["Chapters completed", Object.values(workspace.completed).filter(Boolean).length],
        ["Quizzes submitted", workspace.attempts.length],
      ].map(([label, count]) => <div className="metric" key={label}><dt>{label}</dt><dd>{syncing ? "—" : count}</dd></div>)}
    </dl>
    <div className="dashboard-layout">
      <div className="dashboard-main">
        <section><div className="section-heading"><h2>My courses</h2><Link href="/courses">View catalog</Link></div>
          {!courses.length ? syncing ? <p role="status">Loading enrolled courses…</p> : <Empty title="No enrolled courses yet">Your chapter progress will appear here once you enroll.</Empty> :
            <div className="grid two">{courses.map((course) => {
              const done = course.chapters.filter((chapter) => workspace.completed[course.id + "/" + chapter.id]).length;
              return <Link href={coursePath(course)} className="panel linked course-tile" key={course.id}><SubjectIcon subject={course.subject} /><h3>{course.subject}</h3><p>{course.grade} · {done} of {course.chapters.length} chapters completed</p><progress max={course.chapters.length || 1} value={done} aria-label={course.subject + " course progress"} /></Link>;
            })}</div>}
        </section>
        <section><div className="section-heading"><h2>Study tools</h2></div><div className="study-tool-list">
          {[{ icon: BrainCircuit, href: "/tutor", title: "AI tutor", text: "Work through a topic" }, { icon: FileText, href: "/notes", title: "Notes studio", text: "Build practice from notes" }, { icon: ListChecks, href: "/practice", title: "Practice zone", text: "Test what you know" }].map(({ icon: Icon, href, title, text }) =>
            <Link href={href} className="linked study-tool-row" key={href}><span className="feature-icon"><Icon size={18} aria-hidden /></span><div><h3>{title}</h3><p>{text}</p></div><ArrowRight className="study-tool-arrow" size={18} aria-hidden /></Link>)}
        </div></section>
      </div>
      <aside className="dashboard-rail">
        <section className="panel"><h2>Recent quiz scores</h2><QuizScoreChart attempts={workspace.attempts} loading={syncing} limit={5} /></section>
        <section className="panel recommendation"><h2>Up next</h2>{recommended ? <><p>Revisit {recommended.topic}. Your recent accuracy was {percent(recommended.correct, recommended.graded)}%.</p><Link className="text-link" href={"/practice?" + new URLSearchParams({ subject: recommended.subject, topic: recommended.topic })}>Review with practice</Link></> : <><p>{next ? "Continue the next unfinished chapter in your course." : "Try a short quiz to see which topics you already understand."}</p><Link className="text-link" href={nextCourse ? coursePath(nextCourse) : "/practice"}>{nextCourse ? "Open course" : "Find a quiz"}</Link></>}</section>
      </aside>
    </div>
    <section className="spaced dashboard-plans" aria-labelledby="dashboard-plans">
      <div className="section-heading"><h2 id="dashboard-plans">Study plans</h2><Link href="/subscription">Compare plans</Link></div>
      <p>Paid packages are available to preview.</p>
      <StudyPlans />
    </section>
  </>;
}
