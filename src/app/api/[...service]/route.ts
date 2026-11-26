import { ApiError, authenticate, body } from "@/lib/server/database";
import { courseProgress, gradeAttempt, loadProfile, saveProfile, storedAttempts, suggestPractice, tutor, updateCourseProgress } from "@/lib/server/learning";
import { extract, generate, image, listNotes, removeNote, removeSet, retryExtraction, review } from "@/lib/server/note-service";

const handlers = {
  "profile/get": async (student: string) => ({ profile: await loadProfile(student) }),
  "profile/save": saveProfile,
  "courses/progress": courseProgress,
  "courses/update": updateCourseProgress,
  "practice/recommend": suggestPractice,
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
    if (route !== "notes/extract" && !Object.hasOwn(handlers, route)) return Response.json({ error: "Study endpoint not found." }, { status: 404, headers });
    const student = await authenticate(request);
    const result = route === "notes/extract"
      ? await extract(student, request)
      : await handlers[route as keyof typeof handlers](student, await body(request));
    return Response.json(result, { headers });
  } catch (error) {
    if (error instanceof ApiError) return Response.json({ error: error.message }, { status: error.status, headers });
    console.error("Unexpected study API error", error instanceof Error ? error.name : "unknown");
    return Response.json({ error: "The study service could not complete this request." }, { status: 500, headers });
  }
}
