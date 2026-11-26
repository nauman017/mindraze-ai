"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, BrainCircuit, FileText, GraduationCap, ListChecks, Sparkles } from "lucide-react";
import { useWorkspace } from "./workspace";

export function LearningArt() {
  return <div className="learning-art" aria-hidden="true">
    <div className="art-orbit orbit-outer" /><div className="art-orbit orbit-inner" /><div className="art-grid" />
    <div className="art-tile art-main"><GraduationCap size={67} strokeWidth={1.35} /></div>
    <div className="art-tile art-equation">x²</div><div className="art-tile art-letters">Aa</div>
    <Sparkles className="art-stars" size={27} /><span className="art-dot" />
  </div>;
}

export function Landing() {
  const { user, openDemo } = useWorkspace();
  const router = useRouter();
  return <div className="public-content">
    <section className="landing-hero">
      <div><p className="eyebrow">CLASS 9 &amp; CLASS 10</p><h1>Make every study session count.</h1><p>Study Mathematics, English, Physics, Chemistry, and Biology. Turn your notes into quizzes and find practice that matches your level.</p>
        <div className="actions">{user ? <Link className="button primary" href="/dashboard">Open dashboard</Link> : <><Link className="button primary" href="/register">Create an account</Link><button className="button secondary" onClick={() => { openDemo(); router.push("/dashboard"); }}>Explore demo</button></>}</div>
      </div>
      <div className="landing-art"><LearningArt /></div>
    </section>
    <section className="landing-features" aria-label="Study tools">
      {[
        { icon: BookOpen, title: "Class 9 and 10 courses", text: "Work through lessons across five subjects at your own pace." },
        { icon: BrainCircuit, title: "Tutoring by topic", text: "Ask for a worked example, a grammar explanation, or a practice exercise." },
        { icon: FileText, title: "Study from your notes", text: "Review uploaded pages and build questions with source references." },
        { icon: ListChecks, title: "Practice and progress", text: "Review your answers and find topics that need another look." },
      ].map(({ icon: Icon, title, text }) => <article className="panel" key={title}><span className="feature-icon"><Icon size={22} /></span><h2>{title}</h2><p>{text}</p></article>)}
    </section>
  </div>;
}
