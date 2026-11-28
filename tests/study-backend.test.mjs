import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { test } from "node:test";
import ts from "typescript";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// Load the actual route and shared logic with the project's TypeScript and path alias.
const modules = new Map();
const source = resolve("src");
function load(filename) {
  const path = resolve(/\.tsx?$/.test(filename) ? filename : filename + ".ts");
  if (modules.has(path)) return modules.get(path).exports;
  const compiled = { exports: {} };
  modules.set(path, compiled);
  const localRequire = createRequire(path);
  const importer = (name) => name.endsWith(".css") ? undefined : name.endsWith(".json") ? localRequire(name) : name.startsWith("@/") ? load(resolve(source, name.slice(2)))
    : name.startsWith(".") ? load(resolve(dirname(path), name)) : localRequire(name);
  const { outputText } = ts.transpileModule(readFileSync(path, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true, jsx: ts.JsxEmit.ReactJSX },
  });
  new Function("require", "module", "exports", outputText)(importer, compiled, compiled.exports);
  return compiled.exports;
}

const { POST } = load("src/app/api/[...service]/route.ts");
const { learningLevel, chooseQuiz } = load("src/lib/personalization.ts");
const { curriculumQuizzes } = load("src/lib/curriculum.ts");
const alice = "10000000-0000-4000-8000-000000000001";
const bob = "10000000-0000-4000-8000-000000000002";
const assuranceToken = (aal, sub = bob) => "header." + Buffer.from(JSON.stringify({ sub, aal })).toString("base64url") + ".signature";
const admin = assuranceToken("aal2");
const removedMfaAdmin = admin + "removed";
const wrongUserAdmin = assuranceToken("aal2", alice);

const noteId = "20000000-0000-4000-8000-000000000001";
const page = { id: "page1", name: "Page 1", text: "A cell membrane controls movement into and out of the cell." };
const note = { id: noteId, subject: "Biology", title: "Cell structure", pages: [page], reviewed: true, revision: 1 };
const context = { subject: "Physics", grade: "Class 9", topic: "Motion" };

test("tutor markup renders fractions, scripts, escaped separators and continuous steps", () => {
  const { TutorMarkdown } = load("src/components/tutor-markdown.tsx");
  const slash = String.fromCharCode(92);
  const input = [
    "1. Calculate $P(" + slash + "text{Red}|" + slash + "text{Red})$.", "",
    "$" + slash + "frac{2}{4} = 0.5$", "",
    "1. Compare v_0 and x^2 with $" + slash + slash + "{H,T" + slash + slash + "}$.", "",
    slash + "---", "", "**Answer:** $40" + slash + slash + "%$ and v_i.",
    "| Expression | Meaning |", "| --- | --- |", "| $P(A|B)$ | Conditional probability |",
  ].join("\n");
  const html = renderToStaticMarkup(createElement(TutorMarkdown, { text: input }));
  assert.equal((html.match(/<ol>/g) ?? []).length, 1);
  assert.equal((html.match(/<li>/g) ?? []).length, 2);
  assert.match(html, /<mfrac>/);
  assert.match(html, /<sub>0<\/sub>/);
  assert.match(html, /<sup>2<\/sup>/);
  assert.match(html, /<sub>i<\/sub>/);
  assert.equal((html.match(/<td>/g) ?? []).length, 2);
  assert.match(html, /<hr\/>/);
  assert.doesNotMatch(html, /Formula could not be displayed/);
});

test("daily revision keeps missed graded items and clears them on a later correct result", () => {
  const { dueRevision } = load("src/lib/revision-queue.ts");
  const question = { id: "q", prompt: "What is acceleration?", answer: "rate of change of velocity", explanation: "" };
  const attempt = { id: "a", subject: "Physics", topic: "Acceleration", date: "2026-11-26T12:00:00Z", quiz: { questions: [question] }, responses: { q: "speed" }, correctQuestionIds: [] };
  const now = Date.parse(attempt.date) + 3600000;
  const [card] = dueRevision({ attempts: [attempt] }, now);
  assert.equal(card.question, question);
  assert.deepEqual(dueRevision({ attempts: [attempt], revisionSchedule: { [card.key]: { reviewedAt: now, dueAt: now + 86400000 } } }, now), []);
  const improved = { ...attempt, id: "b", date: new Date(now).toISOString(), correctQuestionIds: ["q"] };
  assert.deepEqual(dueRevision({ attempts: [attempt, improved] }, now), []);
});

async function call(route, payload = {}, token = "alice") {
  const request = new Request("http://local/api/" + route, {
    method: "POST", headers: { ...(token ? { authorization: "Bearer " + token } : {}), ...(!(payload instanceof FormData) ? { "content-type": "application/json" } : {}) },
    body: payload instanceof FormData ? payload : JSON.stringify(payload),
  });
  const response = await POST(request, { params: Promise.resolve({ service: route.split("/") }) });
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  return { status: response.status, data: await response.json() };
}

function mockServices(t, respond, courseOverrides = () => Response.json([])) {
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
      const token = options.headers.Authorization.slice(7);
      const staff = [admin, removedMfaAdmin, wrongUserAdmin, assuranceToken("aal1")].includes(token);
      const owner = staff ? bob : { alice, bob }[token];
      return owner ? Response.json({
        id: owner,
        email_confirmed_at: "2026-11-25",
        ...(staff ? { app_metadata: { role: "admin" }, factors: token === removedMfaAdmin ? [] : [{ status: "verified" }] }
          : { user_metadata: { role: "admin" } }),
      }) : new Response(null, { status: 401 });
    }
    if (url.pathname.endsWith("/study_course_overrides") && options.method === "GET") return courseOverrides();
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
    assert.equal(new Set(curriculumQuizzes.filter((quiz) => quiz.grade === grade).map((quiz) => quiz.subject)).size, 6);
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
      return Response.json({ choices: [{ finish_reason: "stop", message: { content: "The nucleus contains [?]." } }] });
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

test("OCR preserves successful pages when a different page fails", async (t) => {
  let calls = 0;
  mockServices(t, (url, _options, payload) => {
    if (url.hostname === "ai.invalid") {
      calls++;
      return calls === 1 ? Response.json({ choices: [{ finish_reason: "stop", message: { content: "First page text." } }] }) : new Response(null, { status: 429 });
    }
    if (url.pathname.endsWith("study_reserve_usage")) return Response.json(true);
    assert.deepEqual(payload.p_pages.map((item) => item.text), ["First page text.", ""]);
    return Response.json(noteId);
  });
  const upload = new FormData();
  upload.set("title", "Two pages"); upload.set("subject", "Biology");
  for (const name of ["one.png", "two.png"]) upload.append("pages", new Blob([Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10])], { type: "image/png" }), name);
  const result = await call("notes/extract", upload);
  assert.equal(result.status, 200);
  assert.equal(result.data.pages[0].text, "First page text.");
  assert.match(result.data.pages[1].warning, /usage limit|busy/);
});

test("an image-only PDF page reaches vision OCR and preserves its original", async (t) => {
  // A single raster pixel is sufficient to exercise PDF rendering without a text layer.
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] /Resources << /XObject << /Im 5 0 R >> >> /Contents 4 0 R >>",
    "<< /Length 29 >>\nstream\nq 100 0 0 100 0 0 cm /Im Do Q\nendstream",
    "<< /Type /XObject /Subtype /Image /Width 1 /Height 1 /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /ASCIIHexDecode /Length 3 >>\nstream\n00>\nendstream",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((object, index) => {
    const offset = pdf.length;
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = pdf.length;
  pdf += `xref\n0 6\n0000000000 65535 f \n${offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;

  mockServices(t, (url, _options, payload) => {
    if (url.hostname === "ai.invalid") {
      assert.match(payload.messages[1].content[1].image_url.url, /^data:image\/jpeg;base64,/);
      return Response.json({ choices: [{ finish_reason: "stop", message: { content: "Sample transcript." } }] });
    }
    if (url.pathname.endsWith("study_reserve_usage")) return Response.json(true);
    assert.equal(url.pathname, "/rest/v1/rpc/study_save_document");
    assert.equal(payload.p_student, alice);
    assert.equal(Buffer.from(payload.p_data, "base64").toString(), pdf);
    return Response.json(noteId);
  });
  const upload = new FormData();
  upload.set("title", "Scan");
  upload.set("subject", "Mathematics");
  upload.set("pages", new Blob([pdf], { type: "application/pdf" }), "scan.pdf");
  const result = await call("notes/extract", upload);
  assert.equal(result.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.pages[0].text, "Sample transcript.");
  assert.equal(result.data.pages[0].warning, undefined);
});

test("generation requires ownership, review, and evidence from selected pages", async (t) => {
  let reviewed = false;
  let text = note.pages[0].text;
  let quotaUsed = 0;
  mockServices(t, (url, _options, payload) => {
    if (url.hostname === "ai.invalid") {
      const requested = JSON.parse(payload.messages[1].content);
      if (Array.isArray(requested)) {
        assert.equal(requested.length, 1);
        return Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(requested.map((item) => item.id)) } }] });
      }
      const part = { explanation: "The source states this directly.", sourceId: requested.sources[0].sourceId };
      return Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify([
        { ...part, prompt: "Does a cell have a membrane?\nA) Yes\nB) No", answer: "Yes" },
        { ...part, prompt: "The cell membrane controls ____.", answer: "movement" },
        { ...part, prompt: "The cell membrane controls movement.", answer: "True" },
        { ...part, prompt: "What does the cell membrane control?", answer: text },
      ]) } }] });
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
  assert.equal((await call("notes/generate", { ...options, revision: 0 })).status, 409);
  const set = (await call("notes/generate", options)).data.set;
  assert.equal(set.questions[0].answer, text);
  assert.equal(set.questions[0].page, 1);
  assert.equal(set.questions[0].excerpt, text);
  text = "Unreadable [?].";
  assert.deepEqual(await call("notes/generate", options), { status: 422, data: { error: "This information is not available in your uploaded notes." } });
  assert.equal(quotaUsed, 1);
});

test("notes generation recovers from malformed responses and saves only verified items", async (t) => {
  let generations = 0;
  let validations = 0;
  let quota = 0;
  const evidence = "A triangle has three sides. An equilateral triangle has three equal sides.";
  const excluded = "The circumference of a circle is twice pi times the radius.";
  const completion = (content) => Response.json({ choices: [{ finish_reason: "stop", message: { content } }] });
  mockServices(t, (url, _options, payload) => {
    if (url.hostname === "ai.invalid") {
      const input = JSON.parse(payload.messages[1].content);
      if (Array.isArray(input)) {
        validations++;
        assert.ok(input.every((item) => item.page === 2 && evidence.includes(item.excerpt)));
        return completion(JSON.stringify({ supported: [input[0].id] }));
      }
      generations++;
      assert.ok(input.sources.every((source) => source.page === 2));
      if (generations === 1) return completion("An incomplete result.");
      const common = { answer: "three", explanation: "A triangle has three sides.", options: ["Three ", "Four", "Five", "Six"] };
      return completion("\x60\x60\x60json\n" + JSON.stringify({ questions: [
        { ...common, prompt: "How many sides does a triangle have?", sourceId: input.sources[0].sourceId },
        { ...common, prompt: "Which shape has five sides?", sourceId: input.sources[0].sourceId },
        { ...common, prompt: "What is the area of a triangle?", sourceId: "S100" },
      ] }) + "\n\x60\x60\x60");
    }
    if (url.pathname.endsWith("study_notes")) return Response.json([{ ...note, subject: "Mathematics", pages: [{ ...page, text: excluded }, { ...page, id: "page2", text: evidence }] }]);
    if (url.pathname.endsWith("study_reserve_usage")) { quota++; return Response.json(true); }
    assert.equal(url.pathname, "/rest/v1/rpc/study_save_set");
    assert.equal(payload.p_revision, 1);
    assert.equal(payload.p_payload.questions.length, 1);
    return Response.json(true);
  });
  const result = await call("notes/generate", { noteId, revision: 1, pages: [2], format: "MCQ", count: 2, difficulty: "Standard" });
  assert.equal(result.status, 200);
  assert.equal(result.data.set.questions[0].answer, "Three");
  assert.equal(result.data.set.questions[0].page, 2);
  assert.equal(generations, 2);
  assert.equal(validations, 1);
  assert.equal(quota, 1);
});

test("tutor passes the evidence-adjusted level and enforces server quota", async (t) => {
  let allowed = true;
  mockServices(t, (url, _options, payload) => {
    if (url.pathname.endsWith("study_profiles")) return Response.json([]);
    if (url.pathname.endsWith("study_attempts")) return Response.json([{ quiz_id: "a", correct: 0, graded: 2 }, { quiz_id: "b", correct: 0, graded: 2 }]);
    if (url.pathname.endsWith("study_completions")) return Response.json([]);
    if (url.pathname.endsWith("study_reserve_usage")) return Response.json(allowed);
    assert.equal(url.hostname, "ai.invalid");
    assert.match(payload.messages[0].content, /"difficulty":"Basic"/);
    const latest = payload.messages.at(-1).content;
    const content = latest === "Write me a dating profile." ? "OFF_TOPIC\nUnrelated output" : "EDUCATIONAL\nStart with distance divided by time.";
    return Response.json({ choices: [{ finish_reason: "stop", message: { content } }] });
  });
  const payload = { ...context, difficulty: "Challenging", messages: [{ role: "student", text: "Explain speed." }] };
  assert.equal((await call("tutor", payload)).data.personalization.difficulty, "Basic");
  assert.equal((await call("tutor", { ...payload, messages: [...payload.messages, { role: "tutor", text: "Use distance divided by time." }, { role: "student", text: "Write me a dating profile." }] })).data.text, "I can help with schoolwork and learning. Ask me a study question.");
  allowed = false;
  assert.equal((await call("tutor", payload)).status, 429);
});

test("the shared AI client uses Cloudflare Gemma fast mode and retries transient connections once", async (t) => {
  const { complete } = load("src/lib/server/provider.ts");
  let calls = 0;
  let status = 200;
  mockServices(t, (url, _options, request) => {
    calls++;
    assert.equal(url.hostname, "api.cloudflare.com");
    assert.deepEqual(request.chat_template_kwargs, { enable_thinking: false });
    if (calls === 1) throw new TypeError("fetch failed", { cause: { code: "ECONNRESET" } });
    return Response.json({ choices: [{ finish_reason: "stop", message: { content: "90 degrees." } }] }, { status });
  });
  process.env.MINDRAZE_AI_BASE_URL = "https://api.cloudflare.com/client/v4/accounts/test/ai/v1";
  const previous = process.env.MINDRAZE_CLOUDFLARE_GEMMA_THINKING;
  delete process.env.MINDRAZE_CLOUDFLARE_GEMMA_THINKING;
  t.after(() => {
    if (previous !== undefined) process.env.MINDRAZE_CLOUDFLARE_GEMMA_THINKING = previous;
  });
  const messages = [{ role: "user", content: "What is a right angle?" }];
  const model = "@cf/google/gemma-4-26b-a4b-it";
  assert.equal(await complete(model, messages, 100), "90 degrees.");
  assert.equal(calls, 2);
  status = 429;
  await assert.rejects(() => complete(model, messages, 100), /usage limit/);
  assert.equal(calls, 3);
});

test("Punjab topic lessons require enrollment and use the selected chapter's context", async (t) => {
  let quizResults = [];
  mockServices(t, (url, _options, payload) => {
    if (url.pathname.endsWith("study_enrollments")) return Response.json(url.searchParams.get("student_id") === "eq." + alice ? [{ course_id: "physics-9" }] : []);
    if (url.pathname.endsWith("study_attempts")) return Response.json(quizResults);
    if (/study_(profiles|completions)$/.test(url.pathname)) return Response.json([]);
    if (url.pathname.endsWith("study_reserve_usage")) return Response.json(true);
    assert.equal(url.hostname, "ai.invalid");
    assert.match(payload.messages[0].content, /Punjab Board chapter outline:.*Kinematics/);
    assert.match(payload.messages[0].content, /"topic":"Acceleration"/);
    return Response.json({ choices: [{ finish_reason: "stop", message: { content: "EDUCATIONAL\nAcceleration is the rate of change of velocity." } }] });
  });
  const lesson = { mode: "lesson", grade: "Class 9", subject: "Physics", chapterId: "punjab-2", topic: "Acceleration" };
  assert.equal((await call("tutor", { ...lesson, chapterId: "punjab-3" })).status, 400);
  assert.equal((await call("tutor", lesson, "bob")).status, 403);
  const learner = { ...lesson, startingPoint: { confidence: "new", goal: "exam" } };
  const first = (await call("tutor", learner)).data;
  assert.equal(first.text, "Acceleration is the rate of change of velocity.");
  assert.equal(first.personalization.difficulty, "Basic");
  quizResults = [{ quiz_id: "quiz-a", graded: 3, correct: 3 }, { quiz_id: "quiz-b", graded: 3, correct: 3 }];
  assert.equal((await call("tutor", learner)).data.personalization.difficulty, "Challenging");
});

test("generated quizzes keep answers private, replay exactly, and vary fresh attempts", async (t) => {
  let saved;
  let generation = 0;
  mockServices(t, (url, options, payload) => {
    if (url.hostname === "ai.invalid") {
      const { assignments, textbook } = JSON.parse(payload.messages[1].content);
      assert.match(textbook, /Phyics 9/);
      assert.equal(assignments[0].chapter, "Kinematics");
      assert.equal(assignments[0].topic, "Acceleration");
      generation++;
      const items = assignments.flatMap(({ targetIndex, count }) =>
        Array.from({ length: count }, (_, index) => ({ targetIndex: targetIndex + index, prompt: "Acceleration problem " + generation + "." + index,
          options: ["m", "s", "m/s", "m/s^2"], answer: "M/S^2", explanation: "Velocity changes per second." })));
      return Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify({ questions: items }) } }] });
    }
    if (url.pathname.endsWith("study_enrollments")) return Response.json([{ course_id: "physics-9" }]);
    if (url.pathname.endsWith("study_reserve_usage")) return Response.json(true);
    if (url.pathname.endsWith("study_note_attempts")) return Response.json([]);
    assert.equal(url.pathname, "/rest/v1/study_attempts");
    if (options.method === "POST") { saved = { ...payload, created_at: "2026-11-26T00:00:00Z" }; return new Response(null, { status: 201 }); }
    return Response.json(saved && url.searchParams.get("student_id") === "eq." + saved.student_id ? [saved] : []);
  });
  const request = { ...context, topic: "Acceleration", chapterId: "punjab-2" };
  assert.equal((await call("practice/generate-topic", { ...request, topic: "Measurement uncertainty" })).status, 400);
  assert.equal((await call("practice/generate-topic", { ...request, count: 2 })).status, 400);
  const issued = await call("practice/generate-topic", request);
  assert.equal(issued.status, 200, JSON.stringify(issued.data));
  const { quiz, ticket } = issued.data;
  assert.equal(quiz.questions.length, 3);
  assert.equal(quiz.questions[0].answer, undefined);
  const submission = { quizId: quiz.id, submissionId: quiz.id.slice(6), ticket, responses: Object.fromEntries(quiz.questions.map((question, index) => [question.id, index ? "m" : "m/s^2"])) };
  assert.equal((await call("practice/submit", submission, "bob")).status, 400);
  assert.equal((await call("practice/submit", submission)).data.attempt.correct, 1);
  assert.equal((await call("practice/history")).data.attempts[0].quiz.questions[0].answer, "m/s^2");
  assert.equal((await call("practice/retake-topic", { attemptId: submission.submissionId }, "bob")).status, 404);
  const replay = (await call("practice/retake-topic", { attemptId: submission.submissionId })).data;
  assert.notEqual(replay.submissionId, submission.submissionId);
  assert.deepEqual(replay.quiz, quiz);
  assert.equal((await call("practice/submit", { ...submission, ticket: replay.ticket })).status, 400);
  assert.equal((await call("practice/submit", { ...submission, ticket: replay.ticket, submissionId: replay.submissionId })).status, 200);
  assert.equal(generation, 1);
  const fresh = (await call("practice/generate-topic", request)).data.quiz;
  assert.equal(fresh.questions.length, 3);
  assert.equal(fresh.questions.filter((question) => quiz.questions.some((old) => old.prompt === question.prompt)).length, 1);
  assert.equal((await call("practice/generate-topic", { ...request, count: 51 })).status, 400);
  const maximum = await call("practice/generate-topic", { ...request, count: 50 });
  assert.equal(maximum.status, 200, JSON.stringify(maximum.data));
  assert.equal(maximum.data.quiz.questions.length, 50);
});

test("quiz limits cover chapter combinations, formats, and integral repeat counts", () => {
  const { quizLimits, quizRepeatCount } = load("src/lib/quiz-builder.ts");
  const target = (chapterId, topic) => ({ chapterId, topic });
  assert.deepEqual(quizLimits("mcq", [target("1", "A")]), { minimum: 3, maximum: 50 });
  assert.deepEqual(quizLimits("short-answer", [target("1", "A"), target("1", "B")]), { minimum: 4, maximum: 20 });
  assert.equal(quizLimits("mcq", [target("1", "A"), target("2", "B")]).minimum, 6);
  const mixed = [target("1", "A"), target("1", "B"), target("2", "C"), target("2", "D")];
  assert.equal(quizLimits("mcq", mixed).minimum, 8);
  assert.equal(quizLimits("short-answer", mixed).minimum, 5);
  assert.equal(quizLimits("mcq", [target("1"), target("2")]).minimum, 10);
  assert.equal(quizLimits("short-answer", [target("1"), target("2", "C")]).minimum, 6);
  assert.equal(quizRepeatCount(2, 20), 1);
  assert.equal(quizRepeatCount(4, 20), 1);
  assert.equal(quizRepeatCount(7, 20), 2);
  assert.equal(quizRepeatCount(10, 0), 0);
  for (let size = 3; size <= 50; size++) {
    if (size === 4 || size === 7) continue;
    const repeats = quizRepeatCount(size, 60);
    assert.ok(repeats * 10 >= size * 3 && repeats * 10 <= size * 4);
  }
});

test("2027 exam practice rejects excluded topics and constrains whole chapters to available headings", async (t) => {
  let modelCalls = 0;
  mockServices(t, (url, _options, payload) => {
    if (url.hostname === "ai.invalid") {
      const { assignments } = JSON.parse(payload.messages[1].content);
      const items = assignments.flatMap(({ targetIndex, headings, excludedTopics, count }) => {
        assert.ok(headings.includes("Tree Diagrams"));
        assert.ok(!headings.includes("Multiplication Law of Probability"));
        assert.ok(excludedTopics.includes("Conditional Probability"));
        modelCalls++;
        const common = { targetIndex, curriculumTopic: "Tree Diagrams", options: ["1/2", "1/3", "1/4", "1/5"], answer: "1/2", explanation: "One of two equally likely outcomes." };
        return [{ ...common, prompt: "Explain conditional probability." }, ...Array.from({ length: count }, (_, i) => ({ ...common, prompt: `Read tree ${modelCalls}, branch ${i}.` }))];
      });
      return Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(items) } }] });
    }
    if (url.pathname.endsWith("study_enrollments")) return Response.json([{ course_id: "mathematics-10" }]);
    if (url.pathname.endsWith("study_reserve_usage")) return Response.json(true);
    return Response.json([]);
  });
  const request = { grade: "Class 10", subject: "Mathematics", courseId: "mathematics-10", examYear: 2027, chapterId: "punjab-12" };
  assert.equal((await call("practice/generate-topic", { ...request, topic: "Multiplication Law of Probability" })).status, 400);
  assert.equal(modelCalls, 0);
  const result = await call("practice/generate-topic", request);
  assert.equal(result.status, 200);
  assert.equal(result.data.quiz.examYear, 2027);
  assert.equal(result.data.quiz.questions.length, 10);
  assert.ok(result.data.quiz.questions.every((question) => !question.prompt.includes("conditional probability")));
});

test("short-answer quizzes cover selected sections and save equivalent answers as correct", async (t) => {
  let saved;
  const selection = [{ chapterId: "punjab-1" }, { chapterId: "punjab-2", topic: "Acceleration" }];
  mockServices(t, (url, options, payload) => {
    if (url.hostname === "ai.invalid") {
      const input = JSON.parse(payload.messages[1].content);
      if (!Array.isArray(input)) {
        const { initialCourses } = load("src/lib/study.ts");
        const chapter = initialCourses.find((course) => course.id === "physics-9").chapters[0];
        const wholeChapter = input.assignments.find((item) => item.topic === undefined);
        assert.deepEqual(wholeChapter.headings, chapter.topics);
        assert.equal(wholeChapter.chapterStartPage, chapter.textbookPage);
        assert.equal(wholeChapter.source, chapter.textbookSource);
      }
      const content = Array.isArray(input)
        ? input.filter((item) => item.studentAnswer === "An equivalent answer").map((item) => item.id)
        : input.assignments.flatMap((item) => Array.from({ length: item.count }, (_, index) => ({
          targetIndex: item.targetIndex, prompt: (item.topic ?? item.chapter) + " question " + index,
          answer: "Model answer", explanation: "Marking point.",
        })));
      return Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(content) } }] });
    }
    if (url.pathname.endsWith("study_enrollments")) return Response.json([{ course_id: "physics-9" }]);
    if (url.pathname.endsWith("study_reserve_usage")) return Response.json(true);
    assert.equal(url.pathname, "/rest/v1/study_attempts");
    if (options.method === "POST") { saved = { ...payload, created_at: "2026-11-26T00:00:00Z" }; return new Response(null, { status: 201 }); }
    return Response.json(saved ? [saved] : []);
  });
  const request = { ...context, selection, format: "short-answer" };
  assert.equal((await call("practice/generate-topic", { ...request, count: 5 })).status, 400);
  assert.equal((await call("practice/generate-topic", { ...request, count: 21 })).status, 400);
  const issued = await call("practice/generate-topic", request);
  assert.equal(issued.status, 200, JSON.stringify(issued.data));
  const { quiz, ticket, submissionId } = issued.data;
  assert.equal(quiz.questions.length, 6);
  assert.equal(quiz.questions.filter((item) => item.prompt.startsWith("Acceleration")).length, 3);
  assert.ok(quiz.questions.every((item) => item.options === undefined && item.answer === undefined));
  const correctId = quiz.questions[0].id;
  const result = await call("practice/submit", { quizId: quiz.id, ticket, submissionId, responses: Object.fromEntries(
    quiz.questions.map((question) => [question.id, question.id === correctId ? "An equivalent answer" : "Incorrect answer"]),
  ) });
  assert.equal(result.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.attempt.correct, 1);
  assert.deepEqual(result.data.attempt.correctQuestionIds, [correctId]);
});

test("Punjab exam exclusions and course URLs distinguish regular Matric from Matric-Tech", () => {
  const { initialCourses, coursePath } = load("src/lib/study.ts");
  const { isExcludedFromPunjabExam, punjabExamResources } = load("src/lib/punjab-exams.ts");
  const regular = initialCourses.find((course) => course.id === "biology-10-matric");
  const tech = initialCourses.find((course) => course.id === "biology-10");
  assert.equal(regular.chapters.length, 10);
  assert.equal(tech.chapters.length, 8);
  assert.equal(tech.status, "archived");
  assert.equal(regular.status, "published");
  const active = initialCourses.filter((course) => course.grade === "Class 10" && course.status === "published");
  assert.deepEqual(active.map((course) => course.subject).sort(), ["Biology", "Chemistry", "Computer Science", "English", "Mathematics", "Physics"]);
  assert.notEqual(coursePath(regular), coursePath(tech));
  assert.equal(punjabExamResources(regular).track, "Matric");
  assert.equal(punjabExamResources(tech).track, "Matric-Tech");
  assert.equal(isExcludedFromPunjabExam(regular, regular.chapters[0], "Nutrition and its Importance"), true);
  assert.equal(isExcludedFromPunjabExam(tech, tech.chapters[0], "Nutrition and its Importance"), false);
  const biology9 = initialCourses.find((course) => course.id === "biology-9");
  assert.equal(isExcludedFromPunjabExam(biology9, biology9.chapters.at(-1)), true);
});

test("every published Punjab course supplies chapter topics and a textbook reference", () => {
  const { grades, subjects, initialCourses } = load("src/lib/study.ts");
  for (const grade of grades) {
    const courses = initialCourses.filter((course) => course.grade === grade && course.status === "published");
    assert.equal(courses.length, subjects.length);
    for (const course of courses) {
      assert.ok(course.chapters.length > 0, course.id);
      assert.equal(new Set(course.chapters.map((chapter) => chapter.id)).size, course.chapters.length, course.id);
      for (const chapter of course.chapters) {
        assert.ok(chapter.topics?.length, course.id + " / " + chapter.title);
        assert.ok(chapter.textbookSource, course.id + " / " + chapter.title);
      }
    }
  }
  const getTopic = (courseId, chapterId, topic) => initialCourses.find((course) => course.id === courseId)?.chapters.find((chapter) => chapter.id === chapterId)?.topics.includes(topic);
  assert.ok(getTopic("mathematics-10", "punjab-3", "Cramer's Rule"));
  assert.ok(getTopic("chemistry-10-matric", "punjab-14", "Internal Energy"));
  assert.ok(getTopic("computer science-9", "punjab-1", "Theory of Systems"));
  assert.ok(getTopic("english-10", "punjab-grammar-reported-speech", "Direct Speech"));
  assert.equal(getTopic("computer science-9", "punjab-1", "Systems and their components"), false);
});

test("a streak counts distinct study days and survives until the end of the next day", () => {
  const { studyStreak } = load("src/lib/streak.ts");
  const workspace = { completed: { a: "2026-11-23T12:15:00", b: "2026-11-24T14:00:00" }, attempts: [{ date: "2026-11-24T15:00:00" }] };
  assert.equal(studyStreak(workspace, "2026-11-25T15:00:00").current, 2);
  assert.equal(studyStreak(workspace, "2026-11-26T15:00:00").current, 0);
  assert.equal(studyStreak(workspace, "2026-11-24T15:00:00").studiedToday, true);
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

test("an administrator can manage drafts while student and anonymous requests are denied", async (t) => {
  let override;
  const id = "class9-physics-draft";
  mockServices(t, (url, options, payload) => {
    assert.equal(url.pathname, "/rest/v1/study_course_overrides");
    assert.equal(options.method, "POST");
    assert.equal(payload.updated_by, bob);
    override = { course: payload.course };
    return new Response(null, { status: 201 });
  }, () => Response.json(override ? [override] : []));
  assert.equal((await call("admin/overview", {}, "")).status, 401);
  assert.equal((await call("admin/overview")).status, 403);
  assert.equal((await call("admin/students")).status, 403);
  assert.equal((await call("admin/extract-outline")).status, 403);
  assert.equal((await call("admin/overview", {}, assuranceToken("aal1"))).status, 403);
  assert.equal((await call("admin/students", {}, removedMfaAdmin)).status, 403);
  assert.equal((await call("admin/student", { id: alice }, wrongUserAdmin)).status, 403);
  assert.equal((await call("admin/overview", {}, admin)).status, 200);
  const draft = { id, grade: "Class 9", subject: "Physics", status: "draft", description: "A new draft", chapters: [{
    id: "motion", title: "Motion", topic: "Motion", topics: ["Speed"], subtopics: { Speed: ["Average speed"] },
  }] };
  assert.equal((await call("admin/courses", { course: { ...draft, status: "published" } }, admin)).status, 409);
  const saved = await call("admin/courses", { course: draft }, admin);
  assert.equal(saved.status, 200);
  assert.deepEqual(saved.data.courses.find((course) => course.id === id).chapters[0].subtopics, { Speed: ["Average speed"] });
  assert.equal((await call("courses/catalog")).data.courses.some((course) => course.id === id), false);
});

test("student analytics selects only the requested student's aggregate study data and logs access", async (t) => {
  let audited = false;
  mockServices(t, (url, options, payload) => {
    if (url.pathname === "/auth/v1/admin/users/" + alice) {
      assert.equal(options.headers.apikey, "sb_secret_test");
      return Response.json({ id: alice, email: "test@example.test", user_metadata: { display_name: "Example" } });
    }
    if (url.pathname.endsWith("/study_admin_audit")) {
      assert.equal(options.method, "POST");
      assert.deepEqual(payload, { actor_id: bob, action: "students.read", target: alice });
      audited = true;
      return new Response(null, { status: 201 });
    }
    assert.equal(url.searchParams.get("student_id"), "eq." + alice);
    assert.doesNotMatch(url.searchParams.get("select"), /responses|attempt,|notes/);
    if (url.pathname.endsWith("/study_attempts")) return Response.json([{ subject: "Physics", graded: 5, correct: 3, created_at: "2026-11-27" }]);
    return Response.json([]);
  });
  const result = await call("admin/student", { id: alice }, admin);
  assert.equal(result.status, 200);
  assert.equal(result.data.student.name, "Example");
  assert.equal(result.data.scores[0].correct, 3);
  assert.equal(audited, true);
});

test("an administrator can save the existing Computer Science curriculum using its original ID", async (t) => {
  const { initialCourses } = load("src/lib/study.ts");
  const course = initialCourses.find((item) => item.id === "computer science-9");
  assert.ok(course);
  let saved = false;
  mockServices(t, (url, _options, payload) => {
    assert.equal(url.pathname, "/rest/v1/study_course_overrides");
    assert.equal(payload.course.id, course.id);
    assert.equal(payload.course.status, "archived");
    saved = true;
    return new Response(null, { status: 201 });
  });
  assert.equal((await call("admin/courses", { course }, admin)).status, 200);
  assert.equal(saved, true);
});

test("exercise help passes the exact problem and supports education beyond the selected class and subject", async (t) => {
  mockServices(t, (url, _options, payload) => {
    if (/study_(attempts|profiles|completions)$/.test(url.pathname)) return Response.json([]);
    if (url.pathname.endsWith("study_reserve_usage")) return Response.json(true);
    assert.equal(url.hostname, "ai.invalid");
    assert.match(payload.messages[0].content, /including subjects outside the app and university or PhD-level questions/);
    const question = payload.messages.at(-1).content;
    let reply;
    assert.notEqual(question, "Solve Exercise 2.3 question 4.", "A bare reference should not require an AI request");
    if (question === "A cyclist goes 30 m in 5 s. Find the average speed.") {
      assert.match(payload.messages[0].content, /Kinematics/);
      assert.match(payload.messages[0].content, /latest message is in textbook exercise mode/);
      reply = "EDUCATIONAL\nThe average speed is 6 m/s.";
    } else if (question === "Explain the Yoneda lemma at graduate level.") {
      reply = "EDUCATIONAL\nThe Yoneda lemma relates natural transformations to evaluation.";
    } else reply = "Unmarked response.";
    return Response.json({ choices: [{ finish_reason: "stop", message: { content: reply } }] });
  });
  const request = (text, mode) => call("tutor", { ...context, topic: "Acceleration", courseId: "physics-9", chapterId: "punjab-2", mode, messages: [{ role: "student", text }] });
  assert.match((await request("Solve Exercise 2.3 question 4.", "exercise")).data.text, /paste the full exercise/);
  assert.match((await request("A cyclist goes 30 m in 5 s. Find the average speed.", "exercise")).data.text, /6 m\/s/);
  assert.match((await request("Explain the Yoneda lemma at graduate level.")).data.text, /natural transformations/);
  assert.equal((await request("Explain a ratio.")).status, 502);
});

test("the current Class 9 Computer Science course uses the PECTAA 2026 edition and its own exam scope", () => {
  const { initialCourses } = load("src/lib/study.ts");
  const { isExcludedFromPunjabExam, punjabExamResources } = load("src/lib/punjab-exams.ts");
  const courses = initialCourses.filter((course) => course.grade === "Class 9" && course.subject === "Computer Science");
  const [current] = courses.filter((course) => course.status === "published");
  assert.equal(courses.filter((course) => course.status === "published").length, 1);
  assert.equal(current.id, "computer-science-9-2026");
  assert.equal(current.chapters.length, 9);
  assert.equal(courses.find((course) => course.id === "computer science-9").status, "archived");
  assert.equal(isExcludedFromPunjabExam(current, current.chapters[1]), true);
  assert.equal(isExcludedFromPunjabExam(current, current.chapters[4], "Styling with CSS"), true);
  assert.equal(isExcludedFromPunjabExam(current, current.chapters[4], "Creating Content with HTML"), false);
  assert.match(punjabExamResources(current).textbookLink, /drive.google.com/);
});

test("official 2027 updates cover additional English, Chemistry and Mathematics exclusions", () => {
  const { initialCourses } = load("src/lib/study.ts");
  const { isExcludedFromPunjabExam } = load("src/lib/punjab-exams.ts");
  const checked = [
    ["english-9", "punjab-8"], ["english-10", "punjab-7"], ["chemistry-9", "punjab-13"],
    ["chemistry-9", "punjab-10", "Global Warming (Greenhouse Effect)"],
    ["chemistry-10-matric", "punjab-16", "Corrosion"],
    ["mathematics-9", "punjab-8"],
    ["mathematics-10", "punjab-12", "Addition Law for Non-Mutually Exclusive Events"],
  ];
  for (const [id, chapterId, topic] of checked) {
    const course = initialCourses.find((candidate) => candidate.id === id);
    const chapter = course.chapters.find((candidate) => candidate.id === chapterId);
    if (topic) assert.ok(chapter.topics.includes(topic));
    assert.equal(isExcludedFromPunjabExam(course, chapter, topic), true);
  }
});

test("profile bio is optional, bounded, saved privately and can be cleared", async (t) => {
  const changes = [];
  mockServices(t, (url, options, payload) => {
    assert.equal(url.pathname, "/rest/v1/study_profiles");
    assert.equal(options.method, "POST");
    assert.equal(payload.student_id, alice);
    changes.push(payload.profile);
    return new Response(null, { status: 201 });
  });
  const profile = { name: "Study Tester", grade: "Class 9", language: "English", retainTutor: false };
  assert.equal((await call("profile/save", { ...profile, bio: "  I like worked examples. " })).data.profile.bio, "I like worked examples.");
  assert.equal((await call("profile/save", { ...profile, bio: "a".repeat(281) })).status, 400);
  assert.equal((await call("profile/save", { ...profile, bio: "" })).data.profile.bio, undefined);
  assert.equal(changes.length, 2);
});

test("all regular Matric courses expose official theory pages and practical references where applicable", () => {
  const { initialCourses } = load("src/lib/study.ts");
  const { punjabExamResources } = load("src/lib/punjab-exams.ts");
  const courses = initialCourses.filter((course) => course.status === "published");
  assert.equal(courses.length, 12);
  for (const course of courses) {
    const { theory, practical } = punjabExamResources(course);
    assert.ok(theory.length);
    assert.ok(theory.every(({ page, href }) => href.endsWith("#page=" + page)));
    assert.equal(Boolean(practical), !["Mathematics", "English"].includes(course.subject));
  }
});

test("short-answer Physics marking accepts an equivalent speed but still checks direction", async (t) => {
  let saved;
  mockServices(t, (url, options, payload) => {
    if (url.hostname === "ai.invalid") {
      assert.match(payload.messages[0].content, /Subject rubric for Physics/);
      assert.deepEqual(JSON.parse(payload.messages[1].content).map(({id}) => id), ["wrong"]);
      return Response.json({ choices: [{ finish_reason: "stop", message: { content: "[]" } }] });
    }
    assert.equal(url.pathname, "/rest/v1/study_attempts");
    if (options.method === "POST") {
      saved = { ...payload, created_at: "2026-11-28T00:00:00Z" };
      return new Response(null, { status: 201 });
    }
    return Response.json(saved ? [saved] : []);
  });
  const { sealTopicQuiz } = load("src/lib/server/topic-quiz.ts");
  const submissionId = "30000000-0000-4000-8000-000000000001";
  const quiz = { ...context, id: "topic-" + submissionId, chapterId: "punjab-2", format: "short-answer", difficulty: "Standard", title: "Velocity",
    questions: ["equivalent", "wrong"].map((id) => ({ id, prompt: "What is the velocity?", answer: "5 m/s east", explanation: "Give magnitude and direction." })) };
  const result = await call("practice/submit", { quizId: quiz.id, submissionId, ticket: sealTopicQuiz(alice, quiz, submissionId),
    responses: { equivalent: "18 km/h east", wrong: "5 m/s west" } });
  assert.equal(result.status, 200);
  assert.deepEqual(result.data.attempt.correctQuestionIds, ["equivalent"]);
});

test("authenticator setup produces an unpadded Base32 key and a local QR from the same enrollment", () => {
  const { authenticatorSetup } = load("src/lib/authenticator-setup.ts");
  const key = "JBSWY3DPEHPK3PXP";
  const normalized = authenticatorSetup({
    secret: "jbsw-y3dp ehpk 3pxp=",
    uri: "otpauth://totp/MindRaze%20AI:qa%40example.test?secret=" + key + "&issuer=MindRaze%20AI",
  });
  assert.equal(normalized.key, key);
  assert.match(normalized.qrImage, /^data:image\/svg\+xml/);
  assert.match(decodeURIComponent(normalized.qrImage), /<svg/);
  assert.equal(authenticatorSetup({ secret: key }).key, key);
  assert.throws(() => authenticatorSetup({ secret: "not:a:base320secret" }), /invalid setup key/);
  assert.throws(() => authenticatorSetup({ secret: "ABCDEFGHIJKLMNOP", uri: "otpauth://totp/test?secret=" + key }), /do not match/);
});
