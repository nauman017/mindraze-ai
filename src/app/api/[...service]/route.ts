import { adminActivity, extractCourseOutline, listStudents, studentDetails } from "@/lib/server/admin";
import { loadCourses, publishedCourses, saveCourse } from "@/lib/server/course-catalog";
import { ApiError, authenticate, body } from "@/lib/server/database";
import { courseProgress, curriculumCatalog, generateTopicQuiz, gradeAttempt, loadProfile, retakeTopicQuiz, saveProfile, storedAttempts, suggestPractice, tutor, updateCourseProgress } from "@/lib/server/learning";
import { extract, generate, image, listNotes, removeNote, removeSet, retryExtraction, review } from "@/lib/server/note-service";
import { maxNoteReviewBytes } from "@/lib/notes";

export const maxDuration = 300;

const handlers = {
  "profile/get": async (student: string) => ({ profile: await loadProfile(student) }),
  "profile/save": saveProfile,
  "curricula/list": curriculumCatalog,
  "courses/catalog": async () => ({ courses: await publishedCourses() }),
  "admin/overview": async () => ({ courses: await loadCourses(), plans: [], users: [] }),
  "admin/activity": adminActivity,
  "admin/courses": saveCourse,
  "admin/students": listStudents,
  "admin/student": studentDetails,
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
  "notes/image": async (student: string, input: Record<string, unknown>) => {
    const file = await image(student, input);
    return { mime: file.mime, base64: file.data.toString("base64") };
  },
};

const bodyLimits: Record<string, number> = {
  "admin/courses": 500_000,
  "practice/submit": 500_000,
  "notes/review": maxNoteReviewBytes,
};

export async function POST(request: Request, context: RouteContext<"/api/[...service]">) {
  const requestId = crypto.randomUUID();
  const started = performance.now();
  let operation = "unknown";
  function responseHeaders(status = 200) {
    const durationMs = Math.round(performance.now() - started);
    if (status >= 500) {
      console.error(JSON.stringify({ event: "study_api_failure", operation, status, requestId, durationMs }));
    }
    return {
      "Cache-Control": "private, no-store",
      "X-Request-Id": requestId,
      "Server-Timing": `study;dur=${durationMs}`,
    };
  }
  try {
    const route = (await context.params).service.join("/");
    if (route !== "notes/extract" && route !== "admin/extract-outline" && !Object.hasOwn(handlers, route)) {
      return Response.json({ error: "Study endpoint not found." }, { status: 404, headers: responseHeaders(404) });
    }
    operation = route;
    const { student, verifiedStaff } = await authenticate(request, route.startsWith("admin/"));
    if (route === "notes/image" && request.headers.get("accept") === "application/octet-stream") {
      const file = await image(student, await body(request));
      return new Response(Uint8Array.from(file.data), { headers: { ...responseHeaders(), "Content-Type": file.mime, "X-Content-Type-Options": "nosniff" } });
    }
    const result = route === "notes/extract"
      ? await extract(student, request, verifiedStaff)
      : route === "admin/extract-outline" ? await extractCourseOutline(student, request)
      : await handlers[route as keyof typeof handlers](student, await body(request, bodyLimits[route]), verifiedStaff);
    return Response.json(result, { headers: responseHeaders() });
  } catch (error) {
    if (error instanceof ApiError) {
      return Response.json({ error: error.message }, { status: error.status, headers: responseHeaders(error.status) });
    }
    return Response.json({ error: "The study service could not complete this request." }, { status: 500, headers: responseHeaders(500) });
  }
}
