export type QuizFormat = "mcq" | "short-answer";
export type QuizTarget = { chapterId: string; topic?: string };

export function quizLimits(format: QuizFormat, targets: QuizTarget[]) {
  const chapters = new Set(targets.map((target) => target.chapterId));
  const minimum = targets.some((target) => target.topic === undefined) ? (format === "mcq" ? 10 : 6)
    : targets.length <= 1 ? (format === "mcq" ? 3 : 2)
    : targets.length > 3 && chapters.size > 1 ? (format === "mcq" ? 8 : 5)
    : (format === "mcq" ? 6 : 4);
  return { minimum: Math.max(minimum, targets.length), maximum: format === "mcq" ? 50 : 20 };
}

export function quizRepeatCount(total: number, available: number) {
  const minimum = Math.ceil(total * 3 / 10);
  const maximum = Math.floor(total * 4 / 10);
  const nearest = Math.round(total * 35 / 100);
  const repeats = minimum <= maximum ? Math.min(maximum, Math.max(minimum, nearest)) : nearest;
  return Math.min(available, repeats);
}
