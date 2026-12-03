import type { Workspace } from "./study";

const dayMs = 86_400_000;

function calendarDay(value: string) {
  const date = new Date(value);
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / dayMs;
}

export function studyStreak(workspace: Pick<Workspace, "completed" | "attempts">, today: string) {
  const currentDay = calendarDay(today);
  const days = new Map<number, { chapters: number; quizzes: number }>();
  function record(value: string, type: "chapters" | "quizzes") {
    const day = calendarDay(value);
    if (!Number.isFinite(day) || day > currentDay) return;
    const activity = days.get(day) ?? { chapters: 0, quizzes: 0 };
    activity[type]++;
    days.set(day, activity);
  }
  for (const value of Object.values(workspace.completed)) record(value, "chapters");
  for (const attempt of workspace.attempts) record(attempt.date, "quizzes");

  const weekday = new Intl.DateTimeFormat(undefined, { weekday: "short", timeZone: "UTC" });
  const dateLabel = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", timeZone: "UTC" });
  const recent = Number.isFinite(currentDay) ? Array.from({ length: 28 }, (_, index) => {
    const day = currentDay - 27 + index;
    const { chapters, quizzes } = days.get(day) ?? { chapters: 0, quizzes: 0 };
    return { day, label: weekday.format(day * dayMs), date: dateLabel.format(day * dayMs), active: days.has(day), chapters, quizzes, count: chapters + quizzes };
  }) : [];
  const weeks = Array.from({ length: recent.length / 7 }, (_, index) => {
    const week = recent.slice(index * 7, (index + 1) * 7);
    const chapters = week.reduce((total, day) => total + day.chapters, 0);
    const quizzes = week.reduce((total, day) => total + day.quizzes, 0);
    return { day: week[0].day, label: week[0].date, date: week[0].date + " – " + week[6].date, chapters, quizzes, count: chapters + quizzes };
  });
  let current = 0;
  for (let day = days.has(currentDay) ? currentDay : currentDay - 1; days.has(day); day--) current++;
  return { current, studiedToday: days.has(currentDay), week: recent.slice(-7), weeks };
}
