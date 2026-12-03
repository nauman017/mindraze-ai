import type { Subject } from "./study";

export type AdminActivityDay = { day: number; date: string; label: string; count: number; chapters: number; quizzes: number };
export type AdminSubjectScore = { subject: Subject; attempts: number; correct: number; graded: number };
export type AdminActivity = {
  activeAccounts: number;
  chapters: number;
  quizzes: number;
  correct: number;
  graded: number;
  days: AdminActivityDay[];
  weeks: AdminActivityDay[];
  subjects: AdminSubjectScore[];
  limited: boolean;
};
