"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { dateLabel, percent, type Attempt } from "@/lib/study";

type Activity = { day: number; date: string; label: string; count: number; chapters: number; quizzes: number };
const shortDate = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" });

export function StudyActivityChart({ days, weeks, loading }: { days: Activity[]; weeks?: Activity[]; loading: boolean }) {
  const [range, setRange] = useState<"day" | "week">("day");
  const [activeDay, setActiveDay] = useState<number>();
  const visible = range === "week" && weeks ? weeks : days;
  const selected = visible.find(({ day }) => day === activeDay) ?? visible.at(-1);
  const maximum = Math.max(1, ...visible.map(({ count }) => count));
  return <div className="activity-chart" aria-busy={loading}>
    {weeks && <div className="chart-toggle" role="group" aria-label="Study activity range">
      <button type="button" aria-pressed={range === "day"} onClick={() => { setRange("day"); setActiveDay(undefined); }}>7 days</button>
      <button type="button" aria-pressed={range === "week"} onClick={() => { setRange("week"); setActiveDay(undefined); }}>4 weeks</button>
    </div>}
    {loading || !selected ? <p className="chart-placeholder" role="status">Loading saved study activity…</p> : <>
      <div className={range === "week" ? "activity-columns activity-columns-week" : "activity-columns"} role="group" aria-label={range === "week" ? "Saved study activity by week" : "Saved study activity by day"}>
        {visible.map(({ day, label, date, count, chapters, quizzes }) => <button
          type="button" key={day} className="activity-column" aria-pressed={day === selected.day}
          aria-label={date + ", " + chapters + " chapters completed, " + quizzes + " quizzes submitted"}
          onClick={() => setActiveDay(day)}>
          <span className="activity-total" aria-hidden="true">{count}</span>
          <span className="activity-track" aria-hidden="true">
            <span className="activity-stack" style={{ height: count / maximum * 100 + "%" }}>
              <span className="activity-quiz" style={{ flexGrow: quizzes }} />
              <span className="activity-chapter" style={{ flexGrow: chapters }} />
            </span>
          </span>
          <span className="activity-label" aria-hidden="true">{label}</span>
        </button>)}
      </div>
      <div className="chart-legend" aria-hidden="true">
        <span><i className="activity-chapter" />Chapters</span><span><i className="activity-quiz" />Quizzes</span>
      </div>
      <p className="chart-selection" role="status">
        <strong>{selected.date}</strong>
        {selected.count > 0
          ? <> · {selected.chapters} {selected.chapters === 1 ? "chapter" : "chapters"}, {selected.quizzes} {selected.quizzes === 1 ? "quiz" : "quizzes"}</>
          : " · No saved study activity"}
      </p>
    </>}
  </div>;
}

export function QuizScoreChart({ attempts, loading, limit = 8, staff = false }: { attempts: Pick<Attempt, "id" | "title" | "date" | "correct" | "graded">[]; loading: boolean; limit?: number; staff?: boolean }) {
  const [activeAttempt, setActiveAttempt] = useState("");
  const recent = attempts.filter(({ graded, date }) => graded > 0 && Number.isFinite(Date.parse(date)))
    .sort((first, second) => Date.parse(second.date) - Date.parse(first.date)).slice(0, limit).reverse();
  const selected = recent.find(({ id }) => id === activeAttempt) ?? recent.at(-1);
  const points = recent.map((attempt, index) => ({
    attempt,
    x: recent.length === 1 ? 50 : 5 + 90 * index / (recent.length - 1),
    y: 100 - percent(attempt.correct, attempt.graded),
  }));

  return <div className="score-chart" aria-busy={loading}>
    {loading ? <p className="chart-placeholder" role="status">Loading saved quiz scores…</p>
      : !selected ? <div className="chart-placeholder">
        <p>{staff ? "This student has no graded curriculum quizzes yet." : "Submit a graded quiz to see your first score here."}</p>
        {!staff && <Link className="text-link" href="/practice">Find a quiz <ArrowUpRight size={15} aria-hidden /></Link>}
      </div> : <>
        <p className="chart-caption">{recent.length === 1 ? "Most recent graded quiz" : "Last " + recent.length + " graded quizzes, oldest to newest"}</p>
        <div className="score-plot">
          <div className="score-axis" aria-hidden="true"><span>100%</span><span>50%</span><span>0%</span></div>
          <div className="score-grid" role="group" aria-label="Graded quiz scores">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <polyline points={points.map(({ x, y }) => x + "," + y).join(" ")} vectorEffect="non-scaling-stroke" />
            </svg>
            {points.map(({ attempt, x, y }) => <button key={attempt.id} type="button" className="score-point"
              style={{ left: x + "%", top: y + "%" }} aria-pressed={selected.id === attempt.id}
              aria-label={attempt.title + ", " + (100 - y) + "%, " + dateLabel(attempt.date)}
              onClick={() => setActiveAttempt(attempt.id)}><span aria-hidden="true" /></button>)}
          </div>
        </div>
        <div className="score-dates" aria-hidden="true">
          <span>{shortDate.format(new Date(recent[0].date))}</span>
          {recent.length > 1 && <span>{shortDate.format(new Date(recent[recent.length - 1].date))}</span>}
        </div>
        <div className="score-selection">
          <p role="status"><strong>{percent(selected.correct, selected.graded)}%</strong><span>{selected.title} <small>· {selected.correct}/{selected.graded} correct</small><small className="score-result-date">{dateLabel(selected.date)}</small></span></p>
          {!staff && <Link className="text-link" href={"/practice?" + new URLSearchParams({ attempt: selected.id })}>Review answers <ArrowUpRight size={15} aria-hidden /></Link>}
        </div>
      </>}
  </div>;
}
