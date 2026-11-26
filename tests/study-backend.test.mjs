import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { test } from "node:test";
import ts from "typescript";

// Load the actual route and shared logic with the project's TypeScript and path alias.
const modules = new Map();
const source = resolve("src");
function load(filename) {
  const path = resolve(filename.endsWith(".ts") ? filename : filename + ".ts");
  if (modules.has(path)) return modules.get(path).exports;
  const compiled = { exports: {} };
  modules.set(path, compiled);
  const localRequire = createRequire(path);
  const importer = (name) => name.startsWith("@/") ? load(resolve(source, name.slice(2)))
    : name.startsWith(".") ? load(resolve(dirname(path), name)) : localRequire(name);
  const { outputText } = ts.transpileModule(readFileSync(path, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  new Function("require", "module", "exports", outputText)(importer, compiled, compiled.exports);
  return compiled.exports;
}

const { POST } = load("src/app/api/[...service]/route.ts");
const { learningLevel, chooseQuiz } = load("src/lib/personalization.ts");
const { curriculumQuizzes } = load("src/lib/curriculum.ts");
const alice = "10000000-0000-4000-8000-000000000001";
const bob = "10000000-0000-4000-8000-000000000002";
const noteId = "20000000-0000-4000-8000-000000000001";
const page = { id: "page1", name: "Page 1", text: "A cell membrane controls movement into and out of the cell." };
const note = { id: noteId, subject: "Biology", title: "Cell structure", pages: [page], reviewed: true, revision: 1 };
const context = { subject: "Physics", grade: "Class 9", topic: "Motion" };

async function call(route, payload = {}, token = "alice") {
  const request = new Request("http://local/api/" + route, {
    method: "POST", headers: { ...(token ? { authorization: "Bearer " + token } : {}), ...(!(payload instanceof FormData) ? { "content-type": "application/json" } : {}) },
    body: payload instanceof FormData ? payload : JSON.stringify(payload),
  });
  const response = await POST(request, { params: Promise.resolve({ service: route.split("/") }) });
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  return { status: response.status, data: await response.json() };
}

function mockServices(t, respond) {
  const settings = {
    NEXT_PUBLIC_SUPABASE_URL: "https://supabase.invalid",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "public",
    SUPABASE_SECRET_KEY: "sb_secret_test",
    MINDRAZE_AI_API_KEY: "test-key",
    MINDRAZE_AI_BASE_URL: "https://ai.invalid/v1",
    MINDRAZE_AI_TUTOR_MODEL: "test-tutor",
    MINDRAZE_AI_VISION_MODEL: "test-vision",
  };
  for (const [key, value] of Object.entries(settings)) {
    const before = process.env[key];
    process.env[key] = value;
    t.after(() => { if (before === undefined) delete process.env[key]; else process.env[key] = before; });
  }
  t.mock.method(globalThis, "fetch", async (address, options) => {
    const url = new URL(address);
    const payload = options.body ? JSON.parse(options.body) : undefined;
    if (url.pathname === "/auth/v1/user") {
      const owner = { "Bearer alice": alice, "Bearer bob": bob }[options.headers.Authorization];
      return owner ? Response.json({ id: owner }) : new Response(null, { status: 401 });
    }
    return respond(url, options, payload);
  });
}

test("practice picks different levels using distinct quizzes in the same topic", () => {
  const scored = (id, count) => ({ quiz_id: id, correct: count, graded: 3 });
  assert.equal(learningLevel([scored("a", 0), scored("a", 0)]).accuracy, null);
  assert.equal(learningLevel([scored("a", 0), scored("b", 1)]).difficulty, "Basic");
  assert.equal(learningLevel([scored("a", 3), scored("b", 3)]).difficulty, "Challenging");
  const choices = curriculumQuizzes.filter((quiz) => quiz.topic === "Motion");
  assert.equal(chooseQuiz(choices, "Basic").difficulty, "Basic");
  assert.equal(chooseQuiz(choices, "Challenging").difficulty, "Challenging");
  for (const grade of ["Class 9", "Class 10"]) {
    assert.equal(new Set(curriculumQuizzes.filter((quiz) => quiz.grade === grade).map((quiz) => quiz.subject)).size, 5);
  }
});

test("credentials and owner-scoped evidence control recommendations", async (t) => {
  mockServices(t, (url) => {
    assert.equal(url.pathname, "/rest/v1/study_attempts");
    assert.equal(url.searchParams.get("topic"), "eq.Motion");
    assert.equal(url.searchParams.get("grade"), "eq.Class 9");
    const owner = url.searchParams.get("student_id");
    const correct = owner === "eq." + alice ? 0 : 2;
    return Response.json([{ quiz_id: "first", correct, graded: 2 }, { quiz_id: "second", correct, graded: 2 }]);
  });
  assert.equal((await call("practice/recommend", context, "")).status, 401);
  assert.equal((await call("practice/recommend", context, "expired")).status, 401);
  assert.equal((await call("practice/recommend", { ...context, studentId: bob })).data.availableDifficulty, "Basic");
  assert.equal((await call("practice/recommend", context, "bob")).data.availableDifficulty, "Challenging");
});

test("curriculum attempts are graded against server keys and retry safely", async (t) => {
  let saved;
  mockServices(t, (url, options, payload) => {
    assert.equal(url.pathname, "/rest/v1/study_attempts");
    if (options.method === "POST") {
      assert.equal(payload.student_id, alice);
      assert.equal(payload.correct, 1);
      assert.equal(options.headers.Prefer, "resolution=ignore-duplicates");
      saved ??= { ...payload, created_at: "2026-11-25T00:00:00Z" };
      return new Response(null, { status: 201 });
    }
    assert.equal(url.searchParams.get("student_id"), "eq." + alice);
    return Response.json([saved]);
  });
  const payload = { quizId: "9-physics-motion-basic", submissionId: noteId, responses: { 1: "4.0", 2: "100" }, correct: 2 };
  const first = await call("practice/submit", payload);
  const repeat = await call("practice/submit", payload);
  assert.equal(first.status, 200);
  assert.equal(first.data.attempt.correct, 1);
  assert.deepEqual(first, repeat);
});

test("OCR saves originals and flags unclear text for ordered review", async (t) => {
  mockServices(t, (url, options, payload) => {
    if (url.hostname === "ai.invalid") {
      assert.equal(options.headers.Authorization, "Bearer test-key");
      assert.equal(payload.model, "test-vision");
      assert.match(payload.messages[1].content[1].image_url.url, /^data:image\/png;base64,/);
      return Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(["The nucleus contains [?]."]) } }] });
    }
    if (url.pathname.endsWith("study_reserve_usage")) return Response.json(true);
    assert.equal(url.pathname, "/rest/v1/rpc/study_save_note");
    assert.equal(payload.p_student, alice);
    assert.deepEqual(payload.p_pages.map((page) => page.text), ["The nucleus contains [?]."]);
    assert.equal(payload.p_images[0].mime, "image/png");
    return Response.json(noteId);
  });
  const upload = new FormData();
  upload.set("title", "Biology notes");
  upload.set("subject", "Biology");
  upload.append("pages", new Blob([Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10])], { type: "image/png" }), "page.png");
  const result = await call("notes/extract", upload);
  assert.equal(result.status, 200);
  assert.equal(result.data.note.status, "Review required");
  assert.match(result.data.note.pages[0].warning, /uncertain/);
});

test("generation requires ownership, review, and evidence from selected pages", async (t) => {
  let reviewed = false;
  let text = note.pages[0].text;
  let quotaUsed = 0;
  mockServices(t, (url, _options, payload) => {
    if (url.hostname === "ai.invalid") {
      const requested = JSON.parse(payload.messages[1].content);
      if (Array.isArray(requested)) return Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(requested.map((item) => item.id)) } }] });
      return Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify([{ prompt: "What does the cell membrane control?", answer: text, explanation: "The source states this directly.", page: 1, excerpt: text }]) } }] });
    }
    if (url.pathname.endsWith("study_notes")) {
      return Response.json(url.searchParams.get("student_id") === "eq." + alice ? [{ ...note, pages: [{ ...page, text }], reviewed }] : []);
    }
    if (url.pathname.endsWith("study_reserve_usage")) { quotaUsed++; return Response.json(true); }
    assert.equal(url.pathname, "/rest/v1/rpc/study_save_set");
    assert.equal(payload.p_student, alice);
    assert.equal(payload.p_revision, 1);
    return Response.json(true);
  });
  const options = { noteId, pages: [1], format: "Short answer", count: 1, difficulty: "Standard" };
  assert.equal((await call("notes/generate", options, "bob")).status, 404);
  assert.equal((await call("notes/generate", options)).status, 409);
  reviewed = true;
  const set = (await call("notes/generate", options)).data.set;
  assert.equal(set.questions[0].answer, text);
  assert.equal(set.questions[0].page, 1);
  assert.equal(set.questions[0].excerpt, text);
  text = "Unreadable [?].";
  assert.deepEqual(await call("notes/generate", options), { status: 422, data: { error: "This information is not available in your uploaded notes." } });
  assert.equal(quotaUsed, 1);
});

test("tutor passes the evidence-adjusted level and enforces server quota", async (t) => {
  let allowed = true;
  mockServices(t, (url, _options, payload) => {
    if (url.pathname.endsWith("study_profiles")) return Response.json([]);
    if (url.pathname.endsWith("study_attempts")) return Response.json([{ quiz_id: "a", correct: 0, graded: 2 }, { quiz_id: "b", correct: 0, graded: 2 }]);
    if (url.pathname.endsWith("study_reserve_usage")) return Response.json(allowed);
    assert.equal(url.hostname, "ai.invalid");
    assert.match(payload.messages[0].content, /"difficulty":"Basic"/);
    return Response.json({ choices: [{ finish_reason: "stop", message: { content: "Start with distance divided by time." } }] });
  });
  const payload = { ...context, difficulty: "Challenging", messages: [{ role: "student", text: "Explain speed." }] };
  assert.equal((await call("tutor", payload)).data.personalization.difficulty, "Basic");
  allowed = false;
  assert.equal((await call("tutor", payload)).status, 429);
});

test("the second recommendation gathers evidence from a different quiz", async (t) => {
  mockServices(t, () => Response.json([{ quiz_id: "9-physics-motion-standard", correct: 0, graded: 2 }]));
  const result = await call("practice/recommend", context);
  assert.equal(result.status, 200);
  assert.equal(result.data.level.accuracy, null);
  assert.equal(result.data.quizId, "9-physics-motion-basic");
});

test("course completion requires the signed-in student to be enrolled", async (t) => {
  let completed;
  mockServices(t, (url, options, payload) => {
    if (url.pathname.endsWith("study_enrollments")) {
      return Response.json(url.searchParams.get("student_id") === "eq." + alice ? [{ course_id: "physics-9" }] : []);
    }
    assert.equal(url.pathname, "/rest/v1/study_completions");
    if (options.method === "POST") {
      assert.equal(payload.student_id, alice);
      completed = { ...payload, completed_at: "2026-11-25T00:00:00Z" };
      return new Response(null, { status: 201 });
    }
    return Response.json(completed ? [completed] : []);
  });
  const chapter = { courseId: "physics-9", chapterId: "1", studentId: alice };
  assert.equal((await call("courses/update", chapter, "bob")).status, 403);
  assert.equal((await call("courses/update", { ...chapter, chapterId: "other" })).status, 404);
  assert.equal((await call("courses/update", chapter)).data.completed["physics-9/1"], "2026-11-25T00:00:00Z");
});
