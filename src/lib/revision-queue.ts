import { gradeAnswer } from "./personalization";
import type { Workspace } from "./study";

export function dueRevision(workspace: Pick<Workspace, "attempts" | "revisionSchedule">, now: number) {
  const seen = new Set<string>();
  const due = [];
  for (const attempt of [...workspace.attempts].sort((a, b) => b.date.localeCompare(a.date))) {
    for (const question of attempt.quiz.questions) {
      const response = attempt.responses[question.id];
      if (question.subjective || typeof response !== "string") continue;
      const key = JSON.stringify([attempt.subject, attempt.topic, question.prompt.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ")]);
      if (seen.has(key)) continue;
      seen.add(key);
      if (attempt.correctQuestionIds?.includes(question.id) ?? gradeAnswer(response, question.answer)) continue;
      const review = workspace.revisionSchedule?.[key];
      const attemptedAt = Date.parse(attempt.date);
      if (review && review.reviewedAt >= attemptedAt && review.dueAt > now) continue;
      due.push({ key, question, subject: attempt.subject, topic: attempt.topic, attemptId: attempt.id });
    }
  }
  return due;
}
