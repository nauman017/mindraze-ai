"use client";

import Link from "next/link";
import { useState } from "react";
import { Empty } from "./ui";
import { StudyInline } from "./tutor-markdown";
import { useWorkspace } from "./workspace";
import { dueRevision } from "@/lib/revision-queue";

export function RevisionPractice() {
  const { workspace, update } = useWorkspace();
  const [now, setNow] = useState(Date.now);
  const [revealed, setRevealed] = useState<string>();
  const queue = dueRevision(workspace, now);
  const item = queue[0];
  if (!item) return <Empty title="No questions due today" action={<Link className="button primary" href="/practice">Back to practice</Link>}>Missed graded questions appear here for review.</Empty>;

  function schedule(key: string, days: number) {
    const reviewedAt = Date.now();
    update((current) => ({ ...current, revisionSchedule: { ...current.revisionSchedule, [key]: { reviewedAt, dueAt: reviewedAt + days * 86_400_000 } } }));
    setNow(reviewedAt);
    setRevealed(undefined);
  }

  return <section className="panel form-stack">
    <div className="section-heading"><h2>{item.subject} <small>{item.topic}</small></h2><span className="status-pill">{queue.length} due</span></div>
    <p><StudyInline text={item.question.prompt} /></p>
    {revealed === item.key ? <>
      <div className="notice"><strong><StudyInline text={item.question.answer} /></strong><p><StudyInline text={item.question.explanation} /></p></div>
      {item.question.excerpt && <details><summary>Source excerpt</summary><blockquote><StudyInline text={item.question.excerpt} /></blockquote></details>}
      <div className="actions"><button className="button secondary" onClick={() => schedule(item.key, 1)}>Review tomorrow</button>
        <button className="button primary" onClick={() => schedule(item.key, 3)}>Got it · Review in 3 days</button>
        <Link className="text-link" href={"/practice?attempt=" + item.attemptId}>View attempt</Link></div>
    </> : <div className="actions"><button className="button primary" onClick={() => setRevealed(item.key)}>Show answer</button></div>}
  </section>;
}
