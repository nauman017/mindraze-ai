"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type PointerEvent } from "react";
import { BookOpen, BrainCircuit, GraduationCap, ListChecks, ScanLine, Sparkles } from "lucide-react";
import { useWorkspace } from "./workspace";

export function LearningArt() {
  return <div className="learning-art" aria-hidden="true">
    <div className="art-orbit orbit-outer" /><div className="art-orbit orbit-inner" /><div className="art-grid" />
    <div className="art-tile art-main"><GraduationCap size={67} strokeWidth={1.35} /></div>
    <div className="art-tile art-equation">x²</div><div className="art-tile art-letters">Aa</div>
    <Sparkles className="art-stars" size={27} /><span className="art-dot" />
  </div>;
}

function movePreview(event: PointerEvent<HTMLDivElement>) {
  if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const stage = event.currentTarget;
  stage.style.setProperty("--stage-x", Math.max(-9, Math.min(9, event.movementX * .75)) + "px");
  stage.style.setProperty("--stage-y", Math.max(-9, Math.min(9, event.movementY * .75)) + "px");
}

function StudyPreview() {
  const [mode, setMode] = useState<"tutor" | "notes">("tutor");
  return <div className="study-stage" onPointerMove={movePreview} onPointerLeave={(event) => {
    event.currentTarget.style.removeProperty("--stage-x");
    event.currentTarget.style.removeProperty("--stage-y");
  }}>
    <div className="study-stage-grid" aria-hidden="true" />
    <div className="study-orbit" aria-hidden="true"><span /></div>
    <section className="study-preview" aria-labelledby="preview-heading">
      <div className="preview-heading"><span className="preview-icon"><Sparkles size={18} aria-hidden /></span><div><h2 id="preview-heading">Study workspace</h2><p>Sample interaction</p></div></div>
      <div className="preview-tabs" role="group" aria-label="Choose a sample">
        <button type="button" aria-pressed={mode === "tutor"} onClick={() => setMode("tutor")}><BrainCircuit size={17} aria-hidden /> AI tutor</button>
        <button type="button" aria-pressed={mode === "notes"} onClick={() => setMode("notes")}><ScanLine size={17} aria-hidden /> Notes Studio</button>
      </div>
      <div aria-live="polite" className="preview-content">
        {mode === "tutor" ? <div className="preview-example" key="tutor">
          <p className="preview-meta">Class 9 Physics &middot; Kinematics</p>
          <p className="preview-question">A cyclist speeds up from rest to 8 m/s in 4 seconds. What is the acceleration?</p>
          <div className="preview-answer"><span>Worked example</span><p>Acceleration is the change in velocity divided by time.</p><strong>(8 &minus; 0) &divide; 4 = 2 m/s<sup>2</sup></strong></div>
        </div> : <div className="preview-example" key="notes">
          <p className="preview-meta">Reviewed notes &middot; Page 1</p>
          <p className="preview-question">&ldquo;The cell membrane controls which substances enter and leave the cell.&rdquo;</p>
          <div className="preview-answer"><span>Short-answer practice</span><p>What does the cell membrane control?</p><strong>Which substances enter and leave the cell.</strong></div>
        </div>}
      </div>
    </section>
  </div>;
}

export function Landing() {
  const { user, openDemo } = useWorkspace();
  const router = useRouter();
  return <div className="public-content landing">
    <section className="landing-hero" aria-labelledby="landing-title">
      <div className="landing-hero-copy"><p className="eyebrow">PUNJAB BOARD &middot; CLASSES 9 &amp; 10</p>
        <h1 id="landing-title">Your syllabus, <span>at your pace.</span></h1>
        <p>Learn your syllabus with a tutor that adapts to your progress. Turn handwritten notes into exam-style questions with answers you can trace back to the source.</p>
        <div className="actions">{user ? <Link className="button primary" href="/dashboard">Open dashboard</Link> : <><Link className="button primary" href="/register">Create an account</Link><button type="button" className="button secondary" onClick={() => { openDemo(); router.push("/dashboard"); }}>Explore demo</button></>}</div>
      </div>
      <StudyPreview />
    </section>
    <section className="landing-tools" id="study-tools" aria-labelledby="tools-heading">
      <h2 id="tools-heading">Study tools</h2>
      <div className="landing-features">
        {[
          { icon: BrainCircuit, title: "Personalized AI tutor", text: "Get worked examples for your syllabus. Practice results help the tutor adjust the difficulty." },
          { icon: ScanLine, title: "Notes Studio", text: "Upload an image or document, review the extracted text, and generate questions with source excerpts." },
          { icon: BookOpen, title: "Punjab Board courses", text: "Browse chapters and topics in Mathematics, English, Physics, Chemistry, Biology, and Computer Science." },
          { icon: ListChecks, title: "Quizzes and progress", text: "Choose chapters, topics, and a question format. Review your answers, retake a quiz, or generate fresh practice." },
        ].map(({ icon: Icon, title, text }) => <article key={title}><span className="feature-icon"><Icon size={22} aria-hidden /></span><h3>{title}</h3><p>{text}</p></article>)}
      </div>
    </section>
    <section className="landing-vision" id="vision" aria-labelledby="vision-heading"><div><p className="eyebrow">OUR VISION</p><h2 id="vision-heading">Learning that grows with you.</h2></div><p>Give students a clear path through their own syllabus, with practice that adapts as they learn and answers they can check against their notes.</p></section>
    <section className="landing-pricing" id="pricing" aria-labelledby="plans-heading"><h2 id="plans-heading">Study plans</h2><div className="grid two">
      <article className="panel"><h3>Free</h3><p>Explore the learning workspace and available practice.</p><Link href={user ? "/subscription" : "/register"} className="button secondary">Get started</Link></article>
      <article className="panel"><h3>Premium plans</h3><p>Preview subject and all-course subscriptions. Pricing is still being decided.</p><Link href={user ? "/subscription" : "/login"} className="button secondary">View plans</Link></article>
    </div></section>
  </div>;
}
