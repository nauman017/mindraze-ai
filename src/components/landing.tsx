"use client";

import Link from "next/link";
import { StudyPlans } from "./study-plans";
import { demoEnabled } from "@/lib/services";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, BookOpen, BrainCircuit, ListChecks, RotateCcw, ScanLine } from "lucide-react";
import { useWorkspace } from "./workspace";
import { Wordmark } from "./shell";

const physicsSteps = [
  { title: "Choose the formula", explanation: "Acceleration is the change in velocity divided by the time taken.", working: <>a = (v<sub>f</sub> − v<sub>i</sub>) ÷ t</> },
  { title: "Substitute the values", explanation: "The cyclist starts from rest, so the initial velocity is 0 m/s.", working: <>a = (8 m/s − 0 m/s) ÷ 4 s</> },
  { title: "Interpret the result", explanation: "The cyclist gains 2 metres per second of speed each second.", working: <>a = 2 m/s<sup>2</sup></> },
];

function StudyPreview() {
  const [mode, setMode] = useState<"tutor" | "notes" | "practice">("tutor");
  const [step, setStep] = useState(0);
  const [showSource, setShowSource] = useState(false);
  const [challenge, setChallenge] = useState(false);
  const lastStep = step === physicsSteps.length - 1;
  const tutor = mode === "tutor";
  const practice = mode === "practice";
  const lesson = physicsSteps[step];

  return <div className="study-stage">
    <section className="study-preview" data-mode={mode} aria-labelledby="preview-heading">
      <div className="preview-heading"><h2 id="preview-heading">Try a study session</h2></div>
      <div className="preview-tabs" role="group" aria-label="Choose a sample">
        <button type="button" aria-pressed={tutor} onClick={() => setMode("tutor")}><BrainCircuit size={17} aria-hidden /> AI tutor</button>
        <button type="button" aria-pressed={mode === "notes"} onClick={() => setMode("notes")}><ScanLine size={17} aria-hidden /> Notes Studio</button>
        <button type="button" aria-pressed={practice} onClick={() => setMode("practice")}><ListChecks size={17} aria-hidden /> Practice</button>
      </div>
      <div aria-live="polite" className="preview-content">
        <p className="preview-meta">{practice ? "Class 9 Physics · " + (challenge ? "Challenge" : "Foundation") : tutor ? "Class 9 Physics · Kinematics" : "Reviewed notes · Short-answer practice"}</p>
        <p className="preview-question">{practice ? (challenge ? "A cyclist takes 4 s to slow from 8 m/s to 2 m/s. Find the acceleration and explain its sign." : "A cyclist speeds up from 2 m/s to 6 m/s in 4 s. Find the acceleration.") : tutor ? "A cyclist speeds up from rest to 8 m/s in 4 seconds. What is the acceleration?" : "What does the cell membrane control?"}</p>
        {tutor ? <div className="preview-answer" key={step}>
          <h3>{lesson.title}</h3><p>{lesson.explanation}</p><strong className="preview-working">{lesson.working}</strong>
        </div> : practice ? <div className="preview-answer" key={challenge ? "challenge" : "foundation"}>
          <h3>{challenge ? "Explain the direction" : "Work with one formula"}</h3><p>{challenge ? "Use final velocity minus initial velocity. A negative result means acceleration points opposite to the chosen positive direction." : "Find the change in velocity first. Divide by the elapsed time and include the acceleration unit."}</p>
        </div> : <div className="preview-answer" key={showSource ? "source" : "answer"}>
          <h3>{showSource ? "Supporting excerpt · Page 1" : "Sample answer"}</h3>
          {showSource ? <blockquote>“The cell membrane controls <mark>which substances enter and leave the cell</mark>.”</blockquote> : <p>It controls which substances enter and leave the cell.</p>}
        </div>}
      </div>
      <div className="preview-controls">
        {tutor ? <div className="preview-progress" aria-live="polite">
          <span>Step {step + 1} of {physicsSteps.length}</span>
          <div aria-hidden="true">{physicsSteps.map(({ title }, index) => <span key={title} data-filled={index <= step} />)}</div>
        </div> : null}
        <button className="preview-action" type="button" onClick={() => {
          if (tutor) setStep((current) => (current + 1) % physicsSteps.length);
          else if (practice) setChallenge((current) => !current);
          else setShowSource((current) => !current);
        }}>
          {tutor ? (lastStep ? "Restart example" : "Next step") : practice ? (challenge ? "Try foundation" : "Try a challenge") : (showSource ? "Back to answer" : "Show source")}
          {tutor && lastStep ? <RotateCcw size={16} aria-hidden /> : <ArrowRight size={16} aria-hidden />}
        </button>
      </div>
    </section>
  </div>;
}

export function Landing() {
  const { user, openDemo } = useWorkspace();
  const router = useRouter();
  return <div className="public-content landing">
    <section className="landing-hero" aria-labelledby="landing-title">
      <div className="landing-hero-copy">
        <p className="landing-scope">Punjab Board &middot; Classes 9 and 10</p>
        <h1 id="landing-title">Study for Matric at your own pace</h1>
        <p>Work through your textbook with a tutor that adapts to your progress. Turn handwritten notes into exam practice with answers you can check against the source.</p>
        <div className="actions">{user ? <Link className="button primary" href="/dashboard">Open dashboard<ArrowRight size={16} aria-hidden /></Link> : <><Link className="button primary" href="/register">Create an account<ArrowRight size={16} aria-hidden /></Link>{demoEnabled && <button type="button" className="button secondary" onClick={() => { openDemo(); router.push("/dashboard"); }}>Explore demo</button>}</>}</div>
      </div>
      <StudyPreview />
    </section>
    <section className="landing-tools" id="study-tools" aria-labelledby="tools-heading">
      <h2 id="tools-heading">From textbook study to exam practice</h2>
      <div className="landing-features">
        {[
          { icon: BrainCircuit, title: "Personalized AI tutor", text: "Get worked examples for your syllabus. Practice results help the tutor adjust the difficulty." },
          { icon: ScanLine, title: "Notes Studio", text: "Upload an image or document, review the extracted text, and generate questions with source excerpts." },
          { icon: BookOpen, title: "Punjab Board courses", text: "Browse chapters and topics in Mathematics, English, Physics, Chemistry, Biology, and Computer Science." },
          { icon: ListChecks, title: "Quizzes and progress", text: "Choose chapters, topics, and a question format. Review your answers, retake a quiz, or generate fresh practice." },
        ].map(({ icon: Icon, title, text }) => <article key={title}><span className="feature-icon"><Icon size={22} aria-hidden /></span><h3>{title}</h3><p>{text}</p></article>)}
      </div>
    </section>
    <section className="landing-vision" id="vision" aria-labelledby="vision-heading"><h2 id="vision-heading">One syllabus, room to learn</h2><p>Start with the chapters on your course. As you finish lessons and take quizzes, MindRaze uses your progress to suggest what to revisit or practise next.</p></section>
    <section className="landing-pricing" id="pricing" aria-labelledby="plans-heading">
      <div className="section-heading"><h2 id="plans-heading">Study plans</h2><Link href={user ? "/subscription" : "/register"} className="button secondary">{user ? "Compare plans" : "Start free"}</Link></div>
      <p>Compare monthly packages. Paid plans are shown for preview.</p>
      <StudyPlans />
    </section>
    <footer className="landing-footer"><Wordmark /><nav aria-label="Footer"><a href="#study-tools">Study tools</a><a href="#vision">Vision</a><a href="#pricing">Plans</a><Link href="/contact">Contact</Link></nav></footer>
  </div>;
}
