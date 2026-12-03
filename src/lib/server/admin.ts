import type { Course, Subject } from "@/lib/study";
import { validImage } from "@/lib/notes";
import { multipart, transcribeImage } from "./note-service";
import { subjects } from "@/lib/study";
import { ApiError, adminAuth, db, reserveUsage, validId } from "./database";
import { courseProgress } from "./learning";
import type { AdminActivity, AdminActivityDay, AdminSubjectScore } from "@/lib/admin-overview";

type Account = { id: string; email?: string; created_at?: string; email_confirmed_at?: string; app_metadata?: { role?: string }; user_metadata?: { display_name?: unknown; grade?: unknown } };

function studentSummary(account: Account) {
  const display = account.user_metadata?.display_name;
  return {
    id: account.id,
    name: typeof display === "string" && display.trim() ? display.trim().slice(0, 60) : "Student",
    email: account.email ?? "",
    grade: account.user_metadata?.grade === "Class 10" ? "Class 10" : "Class 9",
    verified: Boolean(account.email_confirmed_at),
    joined: account.created_at,
  };
}

async function auditStudentAccess(admin: string, action: "students.list" | "students.read", target?: string) {
  await db("study_admin_audit", { method: "POST", data: { actor_id: admin, action, target } });
}

export async function listStudents(admin: string, input: Record<string, unknown>) {
  const page = input.page ?? 1;
  if (typeof page !== "number" || !Number.isSafeInteger(page) || page < 1 || page > 100000) {
    throw new ApiError(400, "Invalid student list page.");
  }
  const perPage = 25;
  const { users } = await adminAuth<{ users: Account[] }>("users?page=" + page + "&per_page=" + perPage);
  await auditStudentAccess(admin, "students.list");
  return { students: users.filter((account) => account.app_metadata?.role !== "admin").map(studentSummary), hasMore: users.length === perPage };
}

type Score = { subject: Subject; correct: number; graded: number; created_at: string };

const dayMs = 86_400_000;
const activityPageSize = 500;
const activityCap = 5000;
const activityDate = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });
const weekday = new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" });

async function activityRows<T>(table: string, timeColumn: string, start: Date, end: Date, select: string, order: string) {
  const rows: T[] = [];
  for (let offset = 0; offset < activityCap; offset += activityPageSize) {
    const page = await db<T[]>(table, { query: {
      select, and: `(${timeColumn}.gte.${start.toISOString()},${timeColumn}.lte.${end.toISOString()})`,
      order, limit: String(activityPageSize), offset: String(offset),
    } });
    rows.push(...page);
    if (page.length < activityPageSize) return { rows, limited: false };
  }
  const more = await db<unknown[]>(table, { query: {
    select: timeColumn, and: `(${timeColumn}.gte.${start.toISOString()},${timeColumn}.lte.${end.toISOString()})`,
    order, limit: "1", offset: String(activityCap),
  } });
  return { rows, limited: more.length > 0 };
}

export async function adminActivity(): Promise<AdminActivity> {
  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const start = new Date(today - 27 * dayMs);
  const [quizzes, chapters] = await Promise.all([
    activityRows<Score & { student_id: string }>("study_attempts", "created_at", start, now, "student_id,subject,correct,graded,created_at", "created_at.desc,student_id.asc,submission_id.asc"),
    activityRows<{ student_id: string; completed_at: string }>("study_completions", "completed_at", start, now, "student_id,completed_at", "completed_at.desc,student_id.asc,course_id.asc,chapter_id.asc"),
  ]);
  const days = Array.from({ length: 28 }, (_, index): AdminActivityDay => {
    const day = start.getTime() + index * dayMs;
    return { day, date: activityDate.format(day), label: weekday.format(day), count: 0, chapters: 0, quizzes: 0 };
  });
  const accounts = new Set<string>();
  const subjectTotals = new Map<Subject, AdminSubjectScore>();
  let correct = 0;
  let graded = 0;
  for (const attempt of quizzes.rows) {
    const bucket = days[Math.floor((Date.parse(attempt.created_at) - start.getTime()) / dayMs)];
    if (!bucket) continue;
    accounts.add(attempt.student_id);
    bucket.quizzes++;
    bucket.count++;
    correct += attempt.correct;
    graded += attempt.graded;
    const score = subjectTotals.get(attempt.subject) ?? { subject: attempt.subject, attempts: 0, correct: 0, graded: 0 };
    score.attempts++;
    score.correct += attempt.correct;
    score.graded += attempt.graded;
    subjectTotals.set(attempt.subject, score);
  }
  for (const completion of chapters.rows) {
    const bucket = days[Math.floor((Date.parse(completion.completed_at) - start.getTime()) / dayMs)];
    if (!bucket) continue;
    accounts.add(completion.student_id);
    bucket.chapters++;
    bucket.count++;
  }
  const weeks = Array.from({ length: 4 }, (_, index): AdminActivityDay => {
    const range = days.slice(index * 7, (index + 1) * 7);
    const chapters = range.reduce((sum, day) => sum + day.chapters, 0);
    const quizzes = range.reduce((sum, day) => sum + day.quizzes, 0);
    return { day: range[0].day, date: range[0].date + " – " + range[6].date, label: range[0].date, count: chapters + quizzes, chapters, quizzes };
  });
  return {
    activeAccounts: accounts.size, chapters: chapters.rows.length, quizzes: quizzes.rows.length, correct, graded,
    days: days.slice(-7), weeks, subjects: [...subjectTotals.values()].sort((a, b) => b.attempts - a.attempts),
    limited: quizzes.limited || chapters.limited,
  };
}

export async function studentDetails(admin: string, input: Record<string, unknown>) {
  const student = validId(input.id, "student ID");
  const result = await adminAuth<Account | { user: Account }>("users/" + student);
  const account = "user" in result ? result.user : result;
  if (account.id !== student || account.app_metadata?.role === "admin") throw new ApiError(404, "Student account not found.");
  const [progress, attempts, profiles] = await Promise.all([
    courseProgress(student),
    db<Score[]>("study_attempts", { query: { student_id: "eq." + student, select: "subject,correct,graded,created_at", order: "created_at.desc", limit: "100" } }),
    db<{ name?: string; grade?: Course["grade"] }[]>("study_profiles", { query: { student_id: "eq." + student, select: "name:profile->>name,grade:profile->>grade", limit: "1" } }),
  ]);
  const scores = subjects.flatMap((subject) => {
    const items = attempts.filter((item) => item.subject === subject);
    return items.length ? [{
      subject, attempts: items.length,
      correct: items.reduce((sum, item) => sum + item.correct, 0),
      graded: items.reduce((sum, item) => sum + item.graded, 0),
    }] : [];
  });
  await auditStudentAccess(admin, "students.read", student);
  const summary = studentSummary(account);
  const profile = profiles[0];
  return { student: { ...summary, name: profile?.name ?? summary.name, grade: profile?.grade ?? summary.grade }, progress, scores, recent: attempts.slice(0, 15) };
}

export async function extractCourseOutline(admin: string, request: Request) {
  const form = await multipart(request);
  const file = form.get("image");
  if (!(file instanceof File) || file.size > 2 * 1024 * 1024 || !(await validImage(file))) {
    throw new ApiError(400, "Choose a JPEG or PNG outline image up to 2 MiB.");
  }
  await reserveUsage(admin, "uploads", true);
  return { text: await transcribeImage(file.type, Buffer.from(await file.arrayBuffer()).toString("base64")) };
}
