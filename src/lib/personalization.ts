import type { Level } from "./curriculum";

export type Evidence = { quiz_id: string; correct: number; graded: number };
export type LearningLevel = { difficulty: Level; accuracy: number | null; evidence: number; reason: string };

export function learningLevel(recent: Evidence[]): LearningLevel {
  const seen = new Set<string>();
  const distinct = recent.filter((row) => {
    if (seen.has(row.quiz_id)) return false;
    seen.add(row.quiz_id);
    return true;
  }).slice(0, 5);
  const graded = distinct.reduce((sum, row) => sum + row.graded, 0);
  const evidence = distinct.length;
  if (evidence < 2 || graded < 4) return { difficulty: "Standard", accuracy: null, evidence, reason: "A standard starting point while we gather evidence across different quizzes." };
  const accuracy = Math.round(100 * distinct.reduce((sum, row) => sum + row.correct, 0) / graded);
  if (accuracy < 60) return { difficulty: "Basic", accuracy, evidence, reason: "Recent results suggest revisiting the fundamentals with worked examples." };
  if (accuracy >= 85) return { difficulty: "Challenging", accuracy, evidence, reason: "Recent results suggest you’re ready to apply this topic in less familiar problems." };
  return { difficulty: "Standard", accuracy, evidence, reason: "Recent results suggest consolidating this topic with guided practice." };
}

export function chooseQuiz<T extends { difficulty: Level; id: string }>(quizzes: T[], level: Level, latestQuiz?: string) {
  const levels: Record<Level, number> = { Basic: 0, Standard: 1, Challenging: 2 };
  return [...quizzes].sort((a, b) =>
    Math.abs(levels[a.difficulty] - levels[level]) - Math.abs(levels[b.difficulty] - levels[level])
      || Number(a.id === latestQuiz) - Number(b.id === latestQuiz))[0];
}

export function gradeAnswer(actual: string, expected: string) {
  const normalize = (value: string) => value.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
  const a = normalize(actual);
  const b = normalize(expected);
  if (/^[+-]?\d+(\.\d+)?$/.test(a) && /^[+-]?\d+(\.\d+)?$/.test(b)) return Number(a) === Number(b);
  return a === b;
}

