import type { Workspace } from "./study";

const dayMs = 86_400_000;

function calendarDay(value: string) {
  const date = new Date(value);
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / dayMs;
}

export function studyStreak(workspace: Pick<Workspace, "completed" | "attempts">, today: string) {
  const currentDay = calendarDay(today);
  const days = new Set([...Object.values(workspace.completed), ...workspace.attempts.map((item) => item.date)]
    .map(calendarDay).filter((day) => Number.isFinite(day) && day <= currentDay));
  let current = 0;
  for (let day = days.has(currentDay) ? currentDay : currentDay - 1; days.has(day); day--) current++;
  return { current, studiedToday: days.has(currentDay), week: Array.from({ length: 7 }, (_, i) => {
    const day = currentDay - 6 + i;
    const label = Number.isFinite(day) ? new Intl.DateTimeFormat(undefined, { weekday: "short", timeZone: "UTC" }).format(day * dayMs) : "";
    return { label, active: days.has(day) };
  }) };
}
