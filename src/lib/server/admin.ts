import type { Course, Subject } from "@/lib/study";
import { validImage } from "@/lib/notes";
import { multipart, transcribeImage } from "./note-service";
import { subjects } from "@/lib/study";
import { ApiError, adminAuth, db, reserveUsage, validId } from "./database";
import { courseProgress } from "./learning";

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
