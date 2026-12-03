"use client";

import { ArrowRight, BookOpen, ClipboardCheck, RefreshCw, Target, Users } from "lucide-react";
import { useEffect, useState } from "react";
import type { AdminActivity, AdminSubjectScore } from "@/lib/admin-overview";
import { studyRequest } from "@/lib/services";
import { percent, type Course } from "@/lib/study";
import { StudyActivityChart } from "./study-charts";

export function SubjectAccuracy({ scores }: { scores: AdminSubjectScore[] }) {
  const gradedScores = scores.filter((score) => score.graded > 0);
  if (!gradedScores.length) return <p className="admin-no-data">Accuracy appears after the first graded curriculum quiz.</p>;
  return <ul className="admin-bars">
    {gradedScores.map(({ subject, attempts, correct, graded }) => {
      const accuracy = percent(correct, graded);
      return <li key={subject}>
        <div><strong>{subject}</strong><span>{attempts} {attempts === 1 ? "quiz" : "quizzes"} · {correct}/{graded} correct</span></div>
        <progress max={100} value={accuracy} aria-label={subject + " accuracy"} />
        <strong>{accuracy}%</strong>
      </li>;
    })}
  </ul>;
}

export function AdminOverview({ token, courses, openStudents, openCourses }: {
  token: string; courses: Course[] | null; openStudents: () => void; openCourses: () => void;
}) {
  const [delivery, setDelivery] = useState<{ adminCopies: number; sendingKeyConfigured: boolean; adminCopiesValid: boolean }>();
  const [checkingDelivery, setCheckingDelivery] = useState(false);
  const [deliveryError, setDeliveryError] = useState("");

  async function checkDelivery() {
    setCheckingDelivery(true);
    setDeliveryError("");
    setDelivery(undefined);
    try {
      const response = await fetch("/api/contact", {
        headers: { Authorization: "Bearer " + token },
        signal: AbortSignal.timeout(18_000),
      });
      if (!response.ok) throw new Error();
      setDelivery(await response.json());
    } catch { setDeliveryError("Could not check report delivery. Try again."); }
    finally { setCheckingDelivery(false); }
  }

  const [revision, setRevision] = useState(0);
  const [response, setResponse] = useState<{ revision: number; data?: AdminActivity; error?: string } | null>(null);
  const current = response?.revision === revision ? response : null;
  const activity = current?.data;
  useEffect(() => {
    let active = true;
    void studyRequest<AdminActivity>("admin/activity", {}, token).then(
      (data) => { if (active) setResponse({ revision, data }); },
      (error: unknown) => { if (active) setResponse({ revision, error: error instanceof Error ? error.message : "Learning activity could not load." }); },
    );
    return () => { active = false; };
  }, [revision, token]);

  return <div className="admin-overview">
    <section className="panel admin-report" aria-labelledby="admin-learning" aria-busy={!current}>
      <div className="admin-section-heading">
        <div><h2 id="admin-learning">Learning activity</h2><p>Last 28 days · UTC</p></div>
        <button type="button" className="button secondary" disabled={!current} onClick={() => setRevision(revision + 1)}><RefreshCw size={15} aria-hidden />Refresh</button>
      </div>
      {!current && <div className="chart-placeholder" role="status">Loading saved study activity…</div>}
      {current?.error && <p className="notice error" role="alert">{current.error}</p>}
      {activity && <>
        <dl className="admin-metrics">
          <div><dt><Users size={17} aria-hidden />Active accounts</dt><dd>{activity.activeAccounts.toLocaleString()}</dd></div>
          <div><dt><BookOpen size={17} aria-hidden />Chapters completed</dt><dd>{activity.chapters.toLocaleString()}</dd></div>
          <div><dt><ClipboardCheck size={17} aria-hidden />Curriculum quizzes</dt><dd>{activity.quizzes.toLocaleString()}</dd></div>
          <div><dt><Target size={17} aria-hidden />Quiz accuracy</dt><dd>{activity.graded ? percent(activity.correct, activity.graded) + "%" : "—"}</dd></div>
        </dl>
        <StudyActivityChart days={activity.days} weeks={activity.weeks} loading={false} />
        <p className="admin-chart-note">An active account saved a chapter completion or a curriculum quiz. Staff practice is included.</p>
        {activity.limited && <p className="notice warning">Showing up to 5,000 recent records per activity type. Totals cover those records.</p>}
      </>}
    </section>
    <div className="admin-insights">
      <section className="panel admin-report">
        <h2>Accuracy by subject</h2>
        <p>Correct answers across graded questions in the last 28 days.</p>
        {activity && <SubjectAccuracy scores={activity.subjects} />}
      </section>
      <section className="panel admin-report admin-actions">
        <h2>Manage the workspace</h2>
        <button type="button" className="admin-jump" onClick={openStudents}>
          <span><strong>Student directory</strong><small>View enrollments, chapter progress and quiz results</small></span><ArrowRight size={18} aria-hidden />
        </button>
        <button type="button" className="admin-jump" onClick={openCourses}>
          <span><strong>Course catalog</strong><small>{courses ? `${courses.filter((course) => course.status === "published").length} published · ${courses.filter((course) => course.status === "draft").length} drafts` : "Review published courses and drafts"}</small></span><ArrowRight size={18} aria-hidden />
        </button>
        <div>
          <button type="button" className="button secondary" disabled={checkingDelivery} onClick={() => void checkDelivery()}>{checkingDelivery ? "Checking…" : "Check report delivery"}</button>
          {deliveryError && <p className="notice error" role="alert">{deliveryError}</p>}
          {delivery && <p className="notice" role="status">
            {delivery.sendingKeyConfigured ? "Sending key configured." : "Sending key missing."}{" "}
            {!delivery.adminCopiesValid ? "Check the configured admin addresses." : `${delivery.adminCopies} admin ${delivery.adminCopies === 1 ? "copy" : "copies"} configured.`}
          </p>}
        </div>
      </section>
    </div>
  </div>;
}
