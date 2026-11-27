import { extractCourseOutline, listStudents, studentDetails } from "@/lib/server/admin";
import { loadCourses, publishedCourses, saveCourse } from "@/lib/server/course-catalog";
import { ApiError, authenticate, body } from "@/lib/server/database";
import { courseProgress, curriculumCatalog, generateTopicQuiz, gradeAttempt, loadProfile, retakeTopicQuiz, saveProfile, storedAttempts, suggestPractice, tutor, updateCourseProgress } from "@/lib/server/learning";
import { extract, generate, image, listNotes, removeNote, removeSet, retryExtraction, review } from "@/lib/server/note-service";

export const maxDuration = 300;

const handlers = {
  "profile/get": async (student: string) => ({ profile: await loadProfile(student) }),
  "profile/save": saveProfile,
  "curricula/list": curriculumCatalog,
  "courses/catalog": async () => ({ courses: await publishedCourses() }),
  "admin/overview": async () => ({ courses: await loadCourses(), plans: [], users: [] }),
  "admin/courses": saveCourse,
  "admin/students": async (_admin: string, input: Record<string, unknown>) => listStudents(input),
  "admin/student": async (_admin: string, input: Record<string, unknown>) => studentDetails(input),
  "courses/progress": courseProgress,
  "courses/update": updateCourseProgress,
  "practice/recommend": suggestPractice,
  "practice/generate-topic": generateTopicQuiz,
  "practice/retake-topic": retakeTopicQuiz,
  "practice/submit": gradeAttempt,
  "practice/history": storedAttempts,
  "tutor": tutor,
  "notes/list": listNotes,
  "notes/review": review,
  "notes/retry": retryExtraction,
  "notes/generate": generate,
  "notes/delete": removeNote,
  "notes/discard": removeSet,
  "notes/image": image,
};

export async function POST(request: Request, context: RouteContext<"/api/[...service]">) {
  const headers = { "Cache-Control": "private, no-store" };
  try {
    const route = (await context.params).service.join("/");
    if (route !== "notes/extract" && route !== "admin/extract-outline" && !Object.hasOwn(handlers, route)) return Response.json({ error: "Study endpoint not found." }, { status: 404, headers });
    const student = await authenticate(request, route.startsWith("admin/"));
    const result = route === "notes/extract"
      ? await extract(student, request)
      : route === "admin/extract-outline" ? await extractCourseOutline(student, request)
      : await handlers[route as keyof typeof handlers](student, await body(request, route === "practice/submit" || route === "admin/courses" ? 500000 : undefined));
    return Response.json(result, { headers });
  } catch (error) {
    if (error instanceof ApiError) return Response.json({ error: error.message }, { status: error.status, headers });
    console.error("Unexpected study API error", error instanceof Error ? error.name : "unknown");
    return Response.json({ error: "The study service could not complete this request." }, { status: 500, headers });
  }
}
