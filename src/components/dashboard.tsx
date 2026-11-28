"use client";

import Link from "next/link";
import { StudyPlans } from "./study-plans";
import { BookOpen, BrainCircuit, ChartNoAxesCombined, FileText, Flame, ListChecks, Sparkles } from "lucide-react";
import { coursePath, dateLabel, percent, recommendations } from "@/lib/study";
import { LearningArt } from "./landing";
import { Empty, SubjectIcon } from "./ui";
import { useWorkspace } from "./workspace";
import { studyStreak } from "@/lib/streak";

export function Dashboard() {
  const { catalog, workspace, today, syncing } = useWorkspace();
  const streak = studyStreak(workspace, today);
  const courses = catalog.filter((course) => course.status === "published" && workspace.enrollments.includes(course.id))
    .sort((first, second) => Number(second.grade === workspace.profile.grade) - Number(first.grade === workspace.profile.grade));
  const nextCourse = courses.find((course) => course.chapters.some((chapter) => !workspace.completed[course.id + "/" + chapter.id]));
  const next = nextCourse?.chapters.find((chapter) => !workspace.completed[nextCourse.id + "/" + chapter.id]);
  const recent = workspace.attempts[0];
  const recommended = recommendations(workspace).find((item) => !workspace.dismissed.includes(item.subject + "/" + item.topic));

  return <>
    <div className="dashboard-intro"><div><h1>Welcome back, {workspace.profile.name.split(/\s+/)[0]}!</h1><p>Pick up where you left off or try a new study tool.</p></div><span className="status-pill">{workspace.profile.grade}</span></div>
    <div className="dashboard-layout">
      <div className="dashboard-main">
        <section className="dashboard-hero">
          <div className="hero-copy"><p className="hero-label"><Sparkles size={16} /> {next ? nextCourse?.subject : "Your learning path"}</p><h2>{next?.title ?? "Ready for your next study session?"}</h2><p>{next?.objective ?? "Explore courses for your class or find practice matched to your progress."}</p><Link className="button white" href={nextCourse && next ? coursePath(nextCourse) + "&chapter=" + next.id : "/courses"}>{next ? "Continue lesson" : "Explore courses"}</Link></div>
          <LearningArt />
        </section>
        <section><div className="section-heading"><h2>My courses</h2><Link href="/courses">View catalog</Link></div>
          {!courses.length ? <Empty title="Choose your first course">Enroll in a course to track the chapters you finish.</Empty> :
            <div className="grid two">{courses.map((course) => {
              const done = course.chapters.filter((chapter) => workspace.completed[course.id + "/" + chapter.id]).length;
              return <Link href={coursePath(course)} className="panel linked course-tile" key={course.id}><SubjectIcon subject={course.subject} /><h3>{course.subject}</h3><p>{course.grade} · {done} of {course.chapters.length} chapters completed</p><progress max={course.chapters.length || 1} value={done} aria-label={course.subject + " course progress"} /></Link>;
            })}</div>}
        </section>
        <section><div className="section-heading"><h2>Study tools</h2></div><div className="grid three">
          {[{ icon: BrainCircuit, href: "/tutor", title: "AI tutor", text: "Work through a topic.", color: "" }, { icon: FileText, href: "/notes", title: "Notes studio", text: "Build practice from notes.", color: "blue" }, { icon: ListChecks, href: "/practice", title: "Practice zone", text: "Test what you know.", color: "mint" }].map(({ icon: Icon, href, title, text, color }) =>
            <Link href={href} className="panel linked tool-tile" key={href}><span className={"feature-icon " + color}><Icon size={21} /></span><h3>{title}</h3><p>{text}</p></Link>)}
        </div></section>
      </div>
      <aside className="dashboard-rail">
        <section className="panel streak-panel"><div className="section-heading"><h2>Study streak</h2><span className="feature-icon"><Flame size={20} aria-hidden /></span></div>
          {syncing ? <p role="status">Loading saved study activity…</p> : <>
            <p><strong>{streak.current} {streak.current === 1 ? "day" : "days"}</strong>{streak.studiedToday ? " · Studied today" : ""}</p>
            <ul className="streak-week" aria-label="Study activity in the last seven days">{streak.week.map(({ label, active }, index) => <li key={index} data-active={active}><span aria-label={active ? "Studied" : "No activity"}>{active ? "✓" : "·"}</span>{label}</li>)}</ul>
          </>}
          <p>Finish a chapter or submit a quiz to count a study day.</p>
        </section>
        <section className="panel activity-panel"><div className="section-heading"><h2>Your activity</h2><span className="feature-icon mint"><ChartNoAxesCombined size={19} /></span></div><dl className="stats-list"><div><dt>Courses enrolled</dt><dd>{workspace.enrollments.length}</dd></div><div><dt>Chapters completed</dt><dd>{Object.keys(workspace.completed).length}</dd></div><div><dt>Quiz attempts</dt><dd>{workspace.attempts.length}</dd></div></dl><Link className="text-link" href="/progress">View my progress</Link></section>
        <section className="panel"><div className="section-heading"><h2>Recent result</h2></div>{recent ? <><strong>{recent.title}</strong><p>{recent.graded ? percent(recent.correct, recent.graded) + "%" : "Self-review"} · {dateLabel(recent.date)}</p><Link className="text-link" href={"/practice?attempt=" + recent.id}>Review answers</Link></> : <p>Your most recent quiz score will appear here after you finish an attempt.</p>}</section>
        <section className="panel recommendation"><span className="feature-icon"><BookOpen size={19} /></span><h2>Up next</h2>{recommended ? <><p>Revisit {recommended.topic}. Your recent accuracy was {percent(recommended.correct, recommended.graded)}%.</p><Link className="text-link" href={"/practice?" + new URLSearchParams({ subject: recommended.subject, topic: recommended.topic })}>Review with practice</Link></> : <><p>{next ? "Continue the next unfinished chapter in your course." : "Try a short quiz to see which topics you already understand."}</p><Link className="text-link" href={nextCourse ? coursePath(nextCourse) : "/practice"}>{nextCourse ? "Open course" : "Find a quiz"}</Link></>}</section>
      </aside>
    </div>
    <section className="spaced" aria-labelledby="dashboard-plans">
      <div className="section-heading"><h2 id="dashboard-plans">Study plans</h2><Link href="/subscription">Compare plans</Link></div>
      <p>Paid packages are available to preview.</p>
      <StudyPlans />
    </section>
  </>;
}
