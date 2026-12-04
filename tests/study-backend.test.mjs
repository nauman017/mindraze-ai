import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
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
  const path = resolve(/\.tsx?$/.test(filename) ? filename : filename + (existsSync(filename + ".ts") ? ".ts" : ".tsx"));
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

test("sign-in preserves study selections and only returns to local paths", () => {
  const { signInLink, signInDestination } = load("src/lib/workspace-navigation.ts");
  const query = "grade=9&subject=Computer+Science&chapter=punjab-2&file=exercise-2&exam=1";
  const next = new URL(signInLink("/solutions", query), "https://mindraze.test").searchParams.get("next");
  assert.equal(signInDestination(next), "/solutions?" + query);
  assert.equal(signInDestination("/tutor?topic=Limits%3F+%26+Graphs"), "/tutor?topic=Limits%3F+%26+Graphs");
  for (const invalid of [null, "https://example.com", "//example.com", "/\\example.com", "/%2Fexample.com", " /solutions", "/solutions\n"]) {
    assert.equal(signInDestination(invalid), "/dashboard");
  }
});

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

test("legacy OCR math renders both with and without delimiters while preserving literal code", () => {
  const { StudyInline, TutorMarkdown } = load("src/components/tutor-markdown.tsx");
  const formulas = [
    String.raw`Distance = \frac{x^2}{\sqrt{4}} \times 2`,
    String.raw`The next ratio is frac{1}{dfrac{2}{3}}.`,
    String.raw`Then $frac{5}{7}$ and $\frac{8}{9}$.`,
    String.raw`The cube root is sqrt[3]{8}.`,
    String.raw`Angles are \theta_{0} and \theta^2.`,
  ];
  for (const Component of [StudyInline, TutorMarkdown]) {
    const html = renderToStaticMarkup(createElement(Component, { text: formulas.join("\n") }));
    assert.equal((html.match(/<mfrac>/g) ?? []).length, 5);
    assert.match(html, /<msup>/);
    assert.match(html, /<msub>/);
    assert.match(html, /<msqrt>/);
    assert.match(html, /<mroot>/);
    assert.doesNotMatch(html, /Formula could not be displayed/);
  }
  const literal = renderToStaticMarkup(createElement(StudyInline, { text: "A word containing frac remains plain. " + "\x60\\frac{x}{2}\x60" }));
  assert.match(literal, /A word containing frac remains plain/);
  assert.match(literal, /<code>\\frac\{x\}\{2\}<\/code>/);
  assert.doesNotMatch(literal, /<mfrac>/);
  const table = renderToStaticMarkup(createElement(TutorMarkdown, { text: "| Term | Formula |\n| --- | --- |\n| Example | frac{P(A | B)}{P(B)} |" }));
  assert.equal((table.match(/<td>/g) ?? []).length, 2);
  assert.match(table, /<mfrac>/);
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
      const owner = staff ? bob : { alice, bob, unverified: alice, anonymous: alice }[token];
      return owner ? Response.json({
        id: owner,
        ...(token === "unverified" || token === "anonymous" ? {} : { email_confirmed_at: "2026-11-25" }),
        ...(token === "anonymous" ? { is_anonymous: true } : {}),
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

test("student routes require a confirmed account before accessing study data", async (t) => {
  mockServices(t, (url) => {
    assert.equal(url.pathname, "/rest/v1/study_profiles");
    return Response.json([]);
  });
  for (const identity of ["unverified", "anonymous"]) {
    const response = await call("profile/get", {}, identity);
    assert.equal(response.status, 403);
    assert.match(response.data.error, /Confirm your email/);
  }
  assert.equal((await call("profile/get")).status, 200);
});

test("study failures log a correlatable request ID without request or student data", async (t) => {
  mockServices(t, () => { throw new Error("private note text"); });
  const log = t.mock.method(console, "error", () => {});
  const request = new Request("http://local/api/notes/list?private=student", {
    method: "POST", headers: { authorization: "Bearer alice" }, body: JSON.stringify({ text: "private note text" }),
  });
  const response = await POST(request, { params: Promise.resolve({ service: ["notes", "list"] }) });
  assert.equal(response.status, 503);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.match(response.headers.get("server-timing"), /^study;dur=\d+$/);
  assert.equal(log.mock.callCount(), 1);
  const [message] = log.mock.calls[0].arguments;
  const entry = JSON.parse(message);
  assert.equal(entry.requestId, response.headers.get("x-request-id"));
  assert.match(entry.requestId, /^[a-f0-9-]{36}$/);
  assert.equal(entry.operation, "notes/list");
  assert.equal(entry.status, 503);
  assert.doesNotMatch(message, /alice|private|student/);

  const denied = await POST(new Request("http://local/api/notes/list", { method: "POST" }), {
    params: Promise.resolve({ service: ["notes", "list"] }),
  });
  assert.equal(denied.status, 401);
  assert.notEqual(denied.headers.get("x-request-id"), entry.requestId);
  assert.equal(log.mock.callCount(), 1);
});

test("the review route accepts all eight pages of multilingual notes and still enforces page limits", async (t) => {
  const { maxNotePages, maxNotePageCharacters } = load("src/lib/notes.ts");
  const text = "\u0915".repeat(maxNotePageCharacters);
  const pages = Array.from({ length: maxNotePages }, (_, index) => ({ ...page, id: String(index + 1) }));
  let reviewed = 0;
  mockServices(t, (url, _options, payload) => {
    if (url.pathname.endsWith("study_notes")) return Response.json([{ ...note, reviewed: false, pages }]);
    assert.equal(url.pathname, "/rest/v1/rpc/study_review_note");
    assert.deepEqual(payload.p_pages.map((item) => item.text), pages.map(() => text));
    reviewed++;
    return Response.json(true);
  });
  const request = { noteId, revision: 1, pages: pages.map(() => text) };
  assert.ok(Buffer.byteLength(JSON.stringify(request)) > 150_000);
  assert.equal((await call("notes/review", request)).status, 200);
  request.pages[0] += "a";
  assert.equal((await call("notes/review", request)).status, 400);
  request.pages[0] = "a".repeat(800_000);
  assert.equal((await call("notes/review", request)).status, 413);
  assert.equal(reviewed, 1);
});

test("original notes are returned as private binary files at the allowed upload size", async (t) => {
  const { maxNoteUploadBytes } = load("src/lib/notes.ts");
  const bytes = Buffer.alloc(maxNoteUploadBytes, 65);
  bytes.write("%PDF-1.4");
  mockServices(t, (url) => {
    if (url.pathname.endsWith("study_note_images")) return Response.json([]);
    assert.equal(url.pathname, "/rest/v1/study_note_documents");
    assert.equal(url.searchParams.get("note_id"), "eq." + noteId);
    const belongsToStudent = url.searchParams.get("student_id") === "eq." + alice;
    return Response.json(belongsToStudent ? [{ mime_type: "application/pdf", bytes: "\\x" + bytes.toString("hex") }] : []);
  });
  const preview = (token) => POST(new Request("http://local/api/notes/image", {
    method: "POST", headers: { Authorization: "Bearer " + token, Accept: "application/octet-stream", "Content-Type": "application/json" },
    body: JSON.stringify({ noteId, page: 1 }),
  }), { params: Promise.resolve({ service: ["notes", "image"] }) });
  const response = await preview("alice");
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.equal(response.headers.get("content-type"), "application/pdf");
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), bytes);
  assert.equal((await preview("bob")).status, 404);
});

test("note uploads reject oversized PDFs and image batches before storage or OCR", async (t) => {
  const { exceedsNoteUploadLimit, maxNoteUploadBytes, noteUploadTooLarge } = load("src/lib/notes.ts");
  assert.equal(exceedsNoteUploadLimit([{ size: maxNoteUploadBytes }]), false);
  assert.equal(exceedsNoteUploadLimit([{ size: maxNoteUploadBytes - 10 }, { size: 11 }]), true);
  mockServices(t, () => assert.fail("An oversized upload must not reach storage, quota accounting or OCR."));
  for (const [extension, type, sizes] of [
    ["pdf", "application/pdf", [maxNoteUploadBytes + 1]],
    ["png", "image/png", [2 * 1024 * 1024, 2 * 1024 * 1024]],
    ["pdf", "application/pdf", [maxNoteUploadBytes + 65536]],
  ]) {
    const upload = new FormData();
    for (const [index, size] of sizes.entries()) upload.append("pages", new Blob([Buffer.alloc(size)], { type }), `page-${index}.${extension}`);
    const encoded = new Response(upload);
    const request = new Request("http://local/api/notes/extract", {
      method: "POST",
      headers: { authorization: "Bearer alice", "content-type": encoded.headers.get("content-type") },
      body: await encoded.arrayBuffer(),
    });
    const response = await POST(request, { params: Promise.resolve({ service: ["notes", "extract"] }) });
    assert.equal(response.status, 413);
    assert.equal((await response.json()).error, noteUploadTooLarge);
  }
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

function imageOnlyPdf() {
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
  return pdf;
}

test("an image-only PDF page reaches vision OCR and preserves its original", async (t) => {
  const pdf = imageOnlyPdf();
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

test("signed-in OCR concurrency preserves separate originals, reviewed notes and generated sets", async (t) => {
  const concurrency = Number(process.env.MINDRAZE_OCR_TEST_CONCURRENCY ?? 4);
  assert.ok(Number.isInteger(concurrency) && concurrency >= 2 && concurrency <= 20);
  const stored = new Map();
  const sets = new Map();
  const evidence = "A prism can split white light into a spectrum.";
  const fixture = imageOnlyPdf();
  let ocrInFlight = 0;
  let peakOcr = 0;
  const completion = (content) => Response.json({ choices: [{ finish_reason: "stop", message: { content } }] });
  mockServices(t, async (url, _options, payload) => {
    if (url.hostname === "ai.invalid") {
      const input = payload.messages[1].content;
      if (payload.model === "test-vision") {
        assert.match(input[1].image_url.url, /^data:image\/jpeg;base64,/);
        peakOcr = Math.max(peakOcr, ++ocrInFlight);
        await new Promise((resolve) => setTimeout(resolve, 20));
        ocrInFlight--;
        return completion(evidence);
      }
      const content = JSON.parse(input);
      if (Array.isArray(content)) {
        assert.ok(content.every((item) => item.page === 1 && item.excerpt === evidence));
        return completion(JSON.stringify(content.map(({ id }) => id)));
      }
      return completion(JSON.stringify([{
        sourceId: content.sources[0].sourceId, prompt: "What does a prism split white light into?",
        answer: "A spectrum", explanation: evidence,
      }]));
    }
    const table = url.pathname.split("/").at(-1);
    const owner = url.searchParams.get("student_id")?.slice(3);
    const id = (url.searchParams.get("id") ?? url.searchParams.get("note_id"))?.slice(3);
    if (table === "study_reserve_usage") return Response.json(true);
    if (table === "study_save_document") {
      const id = randomUUID();
      stored.set(id, { id, student_id: payload.p_student, title: payload.p_title, subject: payload.p_subject,
        pages: payload.p_pages, reviewed: false, revision: 0, mime_type: payload.p_mime, bytes: "\\x" + Buffer.from(payload.p_data, "base64").toString("hex") });
      return Response.json(id);
    }
    if (table === "study_review_note") {
      const record = stored.get(payload.p_note);
      assert.equal(record.student_id, payload.p_student);
      assert.equal(record.revision, payload.p_revision);
      Object.assign(record, { pages: payload.p_pages, reviewed: true, revision: record.revision + 1 });
      return Response.json(true);
    }
    if (table === "study_save_set") {
      const record = stored.get(payload.p_note);
      assert.equal(record.student_id, payload.p_student);
      assert.equal(record.revision, payload.p_revision);
      sets.set(payload.p_id, { owner: payload.p_student, payload: payload.p_payload });
      return Response.json(true);
    }
    if (table === "study_notes") return Response.json(Array.from(stored.values()).filter((row) => row.student_id === owner && (!id || row.id === id)));
    if (table === "study_sets") return Response.json(Array.from(sets.values()).filter((row) => row.owner === owner));
    if (table === "study_note_images") return Response.json([]);
    if (table === "study_note_documents") {
      const row = stored.get(id);
      return Response.json(row?.student_id === owner ? [{ mime_type: row.mime_type, bytes: row.bytes }] : []);
    }
    assert.fail("Unexpected operation: " + table);
  });
  const started = performance.now();
  const runs = await Promise.all(Array.from({ length: concurrency }, async (_, index) => {
    const token = index % 2 ? "alice" : "bob";
    const other = token === "alice" ? "bob" : "alice";
    const start = performance.now();
    const form = new FormData();
    form.set("title", "Isolated OCR sample " + index);
    form.set("subject", "Physics");
    form.set("pages", new Blob([fixture], { type: "application/pdf" }), "scan.pdf");
    const upload = await call("notes/extract", form, token);
    assert.equal(upload.status, 200);
    assert.equal(upload.data.pages[0].text, evidence);
    const ocrMs = performance.now() - start;
    const noteId = upload.data.note.id;
    const review = await call("notes/review", { noteId, revision: 0, pages: [evidence] }, token);
    assert.equal(review.status, 200);
    const generated = await call("notes/generate", { noteId, revision: review.data.note.revision, pages: [1],
      format: "Short answer", count: 1, difficulty: "Standard" }, token);
    assert.equal(generated.status, 200);
    assert.equal(generated.data.set.questions[0].excerpt, evidence);
    assert.equal((await call("notes/image", { noteId, page: 1 }, other)).status, 404);
    const original = await call("notes/image", { noteId, page: 1 }, token);
    assert.equal(original.status, 200);
    assert.equal(Buffer.from(original.data.base64, "base64").toString(), fixture);
    return { token, noteId, setId: generated.data.set.id, ocrMs, totalMs: performance.now() - start };
  }));
  for (const token of ["alice", "bob"]) {
    const { data } = await call("notes/list", {}, token);
    assert.deepEqual(data.notes.map(({ id }) => id).sort(), runs.filter((run) => run.token === token).map(({ noteId }) => noteId).sort());
    assert.deepEqual(data.sets.map(({ id }) => id).sort(), runs.filter((run) => run.token === token).map(({ setId }) => setId).sort());
  }
  assert.ok(peakOcr >= 2, "at least two OCR calls must overlap");
  const p95 = (field) => Math.round(runs.map((run) => run[field]).sort((a, b) => a - b)[Math.ceil(runs.length * 0.95) - 1]);
  t.diagnostic(`Isolated mock services. ${concurrency} flows passed with ${peakOcr} concurrent OCR calls. OCR p95 ${p95("ocrMs")} ms, flow p95 ${p95("totalMs")} ms, elapsed ${Math.round(performance.now() - started)} ms.`);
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

test("long-answer evidence keeps adjacent source paragraphs together without using uncertain text", () => {
  const { sourceLines } = load("src/lib/notes.ts");
  const reviewed = "Binary search starts at the middle of a sorted list.\n\nCompare the target with the middle item to decide which half to search.";
  const unsure = "Repeat in the remaining half.\n\nSkip this sentence with [?].";
  const document = { pages: [{ text: reviewed }, { text: unsure }] };
  assert.deepEqual(sourceLines(document, [1], true), [{ page: 1, excerpt: reviewed }]);
  assert.equal(sourceLines(document, [1]).length, 2);
  assert.deepEqual(sourceLines(document, [2], true), [{ page: 2, excerpt: "Repeat in the remaining half." }]);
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
        return completion(JSON.stringify({ supported: [
          " " + input[0].id.toLowerCase() + " ", "S1", input[1].id, { id: input[1].id, supported: false },
        ] }));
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

test("contact routes verified and guest reports to the company and approved admins", async (t) => {
  const { GET: deliveryConfig, POST: contact } = load("src/app/api/contact/route.ts");
  const oldKey = process.env.MINDRAZE_SUPPORT_RESEND_KEY;
  t.after(() => {
    if (oldKey === undefined) delete process.env.MINDRAZE_SUPPORT_RESEND_KEY;
    else process.env.MINDRAZE_SUPPORT_RESEND_KEY = oldKey;
  });
  const report = { category: "Bug report", summary: "Quiz button", location: "Practice zone", details: "The quiz button stopped responding after I selected Physics and opened the practice quiz builder." };
  const callContact = (data = report, token = "student", ip) => contact(new Request("https://mindraze.test/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}), ...(ip ? { "x-vercel-forwarded-for": ip } : {}) },
    body: JSON.stringify(data),
  }));
  let deliveries = 0;
  let verifiedSender = true;
  let conflict = false;
  t.mock.method(globalThis, "fetch", async (address, options) => {
    const url = new URL(address);
    if (url.pathname === "/auth/v1/user") {
      const staff = options.headers.Authorization === "Bearer " + admin;
      return Response.json({
        id: staff ? bob : alice, email: "student@example.test", email_confirmed_at: "2026-12-01",
        ...(staff ? { app_metadata: { role: "admin" }, factors: [{ status: "verified" }] } : {}),
      });
    }
    if (url.pathname === "/auth/v1/admin/users") return Response.json({ users: [
      { email: "Admin@example.test", email_confirmed_at: "2026-12-01", app_metadata: { role: "admin" } },
      { email: "admin@example.test", email_confirmed_at: "2026-12-01", app_metadata: { role: "admin" } },
      { email: "another-admin@example.test", email_confirmed_at: "2026-12-01", app_metadata: { role: "admin" } },
      { email: "info@velloxtech.com", email_confirmed_at: "2026-12-01", app_metadata: { role: "admin" } },
      { email: "student@example.test", email_confirmed_at: "2026-12-01", user_metadata: { role: "admin" } },
      { email: "unverified@example.test", app_metadata: { role: "admin" } },
    ] });
    assert.equal(url.href, "https://api.resend.com/emails/batch");
    assert.match(options.headers["Idempotency-Key"], /^mindraze-support\/[a-f\d]{64}\/\d+$/);
    const reporter = verifiedSender ? "student@example.test" : "guest@example.test";
    assert.deepEqual(JSON.parse(options.body), ["info@velloxtech.com", "admin@example.test", "another-admin@example.test"].map((email) => ({
      from: "MindRaze Support <noreply@velloxtech.com>",
      to: [email],
      reply_to: reporter,
      subject: "MindRaze support report: Bug report",
      text: "Summary: Quiz button\nReporter email: " + reporter + "\nPage or feature: Practice zone\n\n" + report.details,
    })));
    deliveries++;
    return conflict ? Response.json({ name: "invalid_idempotent_request" }, { status: 409 }) : Response.json({ data: [
      { id: "mock-email" }, { id: "mock-admin-email" }, { id: "mock-second-admin-email" },
    ] });
  });
  for (const [name, value] of Object.entries({ NEXT_PUBLIC_SUPABASE_URL: "https://supabase.invalid", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "public", SUPABASE_SECRET_KEY: "sb_secret_test", VERCEL: "1", NODE_ENV: "production" })) {
    const before = process.env[name];
    process.env[name] = value;
    t.after(() => { if (before === undefined) delete process.env[name]; else process.env[name] = before; });
  }
  delete process.env.MINDRAZE_SUPPORT_RESEND_KEY;
  assert.equal((await callContact()).status, 503);
  process.env.MINDRAZE_SUPPORT_RESEND_KEY = "mock-send-key";
  assert.equal((await callContact(report, "")).status, 403);
  assert.equal((await callContact({ ...report, details: "x".repeat(1401) })).status, 400);
  assert.equal((await callContact({ ...report, details: report.details.replace(" builder", "") })).status, 400);
  assert.equal((await callContact(report, "", "192.0.2.10")).status, 400);
  assert.equal(deliveries, 0);
  const sent = await callContact({ ...report, to: "unexpected@example.test", replyEmail: "other@example.test" });
  assert.equal(sent.headers.get("cache-control"), "private, no-store");
  assert.deepEqual(await sent.json(), { sent: true, reportId: "mock-email", replyTo: "student@example.test" });
  verifiedSender = false;
  const guest = await callContact({ ...report, replyEmail: "guest@example.test" }, "", "192.0.2.10");
  assert.equal(guest.status, 200);
  assert.equal((await guest.json()).replyTo, "guest@example.test");
  verifiedSender = true;
  conflict = true;
  assert.equal((await callContact()).status, 429);
  const config = (token) => deliveryConfig(new Request("https://mindraze.test/api/contact", { headers: { Authorization: "Bearer " + token } }));
  assert.equal((await config("student")).status, 403);
  assert.deepEqual(await (await config(admin)).json(), { sendingKeyConfigured: true, adminCopies: 2, adminCopiesValid: true });
});

test("signup forwards only validated fields and maps hosted email errors", async (t) => {
  const { POST: signup } = load("src/app/api/auth/signup/route.ts");
  const origin = "https://mindraze.test";
  let code;
  let requests = 0;
  mockServices(t, (url, options, payload) => {
    requests++;
    assert.equal(url.pathname, "/auth/v1/signup");
    assert.equal(url.searchParams.get("redirect_to"), origin + "/login");
    assert.equal(options.headers.apikey, "public");
    assert.deepEqual(payload, {
      email: "student@example.test", password: "A-long-password", data: { display_name: "Test Student", grade: "Class 9" },
    });
    return code ? Response.json({ error_code: code }, { status: 422 }) : Response.json({ id: alice });
  });
  const input = { email: "student@example.test", password: "A-long-password", name: "Test Student", grade: "Class 9", redirect_to: "https://example.com" };
  const submit = (data = input, from = origin) => signup(new Request(origin + "/api/auth/signup", {
    method: "POST", headers: { Origin: from, "Content-Type": "application/json" }, body: JSON.stringify(data),
  }));
  assert.equal((await submit(input, "https://other.test")).status, 403);
  assert.equal((await submit({ ...input, grade: "Invalid" })).status, 400);
  assert.equal(requests, 0);
  assert.deepEqual(await (await submit()).json(), {});
  code = "email_address_not_authorized";
  const failed = await submit();
  assert.equal(failed.status, 503);
  assert.match((await failed.json()).error, /Confirmation emails are unavailable/);
});

test("confirmation resend and recovery use fixed redirects and report mail failures without exposing account details", async (t) => {
  const { POST: sendEmail } = load("src/app/api/auth/email/[action]/route.ts");
  const origin = "https://mindraze.test";
  let reply = () => new Response(null, { status: 204 });
  let calls = 0;
  mockServices(t, (url, request, payload) => {
    calls++;
    assert.equal(request.headers.apikey, "public");
    assert.equal(request.redirect, "error");
    const resend = url.pathname === "/auth/v1/resend";
    assert.ok(resend || url.pathname === "/auth/v1/recover");
    assert.equal(url.searchParams.get("redirect_to"), origin + (resend ? "/login" : "/reset-password"));
    assert.deepEqual(payload, resend ? { email: "student@example.test", type: "signup" } : { email: "student@example.test" });
    return reply();
  });
  const log = t.mock.method(console, "warn", () => {});
  const callEmail = (action, email = "student@example.test", from = origin) => sendEmail(new Request(origin + "/api/auth/email/" + action, {
    method: "POST", headers: { Origin: from, "Content-Type": "application/json" },
    body: JSON.stringify({ email, type: "email_change", redirect_to: "https://unrelated.example" }),
  }), { params: Promise.resolve({ action }) });
  assert.equal((await callEmail("invite")).status, 404);
  assert.equal((await callEmail("resend", "student@example.test", "https://unrelated.example")).status, 403);
  assert.equal((await callEmail("recover", "invalid")).status, 400);
  assert.equal(calls, 0);
  for (const action of ["resend", "recover"]) {
    const response = await callEmail(action);
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    assert.deepEqual(await response.json(), { accepted: true });
  }
  for (const code of ["user_not_found", "email_already_confirmed"]) {
    reply = () => Response.json({ error_code: code, message: "student@example.test" }, { status: 422 });
    assert.deepEqual(await (await callEmail("resend")).json(), { accepted: true });
  }
  reply = () => Response.json({ error_code: "over_email_send_rate_limit" }, { status: 429 });
  const limited = await callEmail("resend");
  assert.equal(limited.status, 429);
  assert.match((await limited.json()).error, /wait a few minutes/);
  reply = () => Response.json({ error_code: "unexpected_failure", message: "private SMTP diagnostic" }, { status: 500 });
  const unavailable = await callEmail("recover");
  assert.equal(unavailable.status, 503);
  assert.doesNotMatch((await unavailable.json()).error, /private SMTP/);
  assert.equal(log.mock.callCount(), 2);
  for (const [index, response] of [limited, unavailable].entries()) {
    const [message] = log.mock.calls[index].arguments;
    assert.equal(JSON.parse(message).requestId, response.headers.get("x-request-id"));
    assert.doesNotMatch(message, /example\.test|private SMTP/);
  }
});

test("account email origin accepts the browser's loopback address without allowing a different host or port", () => {
  const { accountOrigin } = load("src/lib/server/account-origin.ts");
  const read = (origin, host) => accountOrigin(new Request("http://localhost:4319/api/auth/email/resend", {
    headers: { Origin: origin, Host: host },
  }), "Rejected origin");
  assert.equal(read("http://127.0.0.1:4319", "127.0.0.1:4319"), "http://127.0.0.1:4319");
  assert.equal(read("http://localhost:4319", "localhost:4319"), "http://localhost:4319");
  assert.throws(() => read("http://localhost:4319", "127.0.0.1:4319"), /Rejected origin/);
  assert.throws(() => read("http://127.0.0.1:4319", "localhost:4319"), /Rejected origin/);
  assert.throws(() => read("http://127.0.0.1:4320", "127.0.0.1:4320"), /Rejected origin/);
  assert.throws(() => read("http://unrelated.test:4319", "unrelated.test:4319"), /Rejected origin/);
});

test("the admin overview aggregates study activity without returning student records", async (t) => {
  const now = new Date();
  const earlier = new Date(now.getTime() - 8 * 86_400_000).toISOString();
  let reads = 0;
  mockServices(t, (url) => {
    reads++;
    assert.equal(url.searchParams.get("limit"), "500");
    assert.match(url.searchParams.get("and"), /\.gte\..*\.lte\./);
    if (url.pathname.endsWith("study_completions")) return Response.json([
      { student_id: alice, completed_at: now.toISOString() },
      { student_id: bob, completed_at: earlier },
    ]);
    assert.ok(url.pathname.endsWith("study_attempts"));
    return Response.json([
      { student_id: alice, subject: "Physics", correct: 1, graded: 2, created_at: now.toISOString() },
      { student_id: alice, subject: "Physics", correct: 9, graded: 10, created_at: earlier },
    ]);
  });
  for (const [identity, status] of [["", 401], ["alice", 403], [assuranceToken("aal1"), 403]]) {
    assert.equal((await call("admin/activity", {}, identity)).status, status);
  }
  assert.equal(reads, 0);
  const result = await call("admin/activity", {}, admin);
  assert.equal(result.status, 200);
  const { activeAccounts, correct, graded, quizzes, chapters, days, weeks, subjects } = result.data;
  assert.deepEqual([activeAccounts, correct, graded, quizzes, chapters], [2, 10, 12, 2, 2]);
  assert.equal(days.length, 7);
  assert.deepEqual(weeks.map((week) => week.count), [0, 0, 2, 2]);
  assert.deepEqual(subjects, [{ subject: "Physics", attempts: 2, correct: 10, graded: 12 }]);
  assert.doesNotMatch(JSON.stringify(result.data), new RegExp(alice + "|" + bob));
});

test("only staff with verified MFA get the higher monthly study allowance", async (t) => {
  const requests = [];
  mockServices(t, (url, _options, payload) => {
    if (url.pathname.endsWith("study_reserve_usage")) {
      requests.push([payload.p_student, payload.p_limit]);
      return Response.json(payload.p_limit >= 1000);
    }
    if (url.hostname === "ai.invalid") return Response.json({ choices: [{ finish_reason: "stop", message: { content: "EDUCATIONAL\nDivide distance by time." } }] });
    return Response.json([]);
  });
  const input = { ...context, messages: [{ role: "student", text: "How do I calculate speed?" }], verifiedStaff: true };
  const previous = process.env.MINDRAZE_MONTHLY_TUTOR;
  process.env.MINDRAZE_MONTHLY_TUTOR = "30";
  t.after(() => {
    if (previous === undefined) delete process.env.MINDRAZE_MONTHLY_TUTOR;
    else process.env.MINDRAZE_MONTHLY_TUTOR = previous;
  });
  for (const token of ["alice", assuranceToken("aal1"), removedMfaAdmin, wrongUserAdmin]) {
    assert.equal((await call("tutor", input, token)).status, 429);
  }
  assert.equal((await call("tutor", input, admin)).status, 200);
  assert.deepEqual(requests, [[alice, 30], [bob, 30], [bob, 30], [bob, 30], [bob, 1000]]);
});

test("tutor handles greetings and retries unlabeled replies without exposing them", async (t) => {
  let calls = 0;
  let quota = 0;
  const replies = ["## **EDUCATIONAL:** Velocity includes direction.", "Unlabeled first reply", "EDUCATIONAL: Acceleration is the change in velocity per unit time.", "Unlabeled first reply", "OFF_TOPIC", "Unlabeled first reply", "Another unlabeled reply"];
  mockServices(t, (url, _options, payload) => {
    if (url.pathname.endsWith("study_reserve_usage")) { quota++; return Response.json(true); }
    if (url.hostname !== "ai.invalid") return Response.json([]);
    const content = replies[calls++];
    if ([3, 5, 7].includes(calls)) {
      assert.match(payload.messages[0].content, /first line of your reply must be exactly EDUCATIONAL/);
      assert.equal(payload.messages.length, 2);
    }
    return Response.json({ choices: [{ finish_reason: "stop", message: { content } }] });
  });
  const ask = (text) => call("tutor", { ...context, messages: [{ role: "student", text }] });
  assert.match((await ask("Hi!")).data.text, /What would you like to study/);
  assert.equal(calls, 0);
  assert.equal(quota, 0);
  assert.equal((await ask("What is velocity?")).data.text, "Velocity includes direction.");
  assert.equal((await ask("Explain acceleration.")).data.text, "Acceleration is the change in velocity per unit time.");
  assert.match((await ask("Write a dating profile.")).data.text, /Ask me a study question/);
  const failure = await ask("What is displacement?");
  assert.equal(failure.status, 502);
  assert.doesNotMatch(failure.data.error, /Unlabeled reply/i);
  assert.equal(calls, 7);
  assert.equal(quota, 4);
});

test("tutor rechecks applied questions and keeps unrelated requests declined", async (t) => {
  let calls = 0;
  let quota = 0;
  const examples = new Map([
    ["I'm building a real app. How can I implement authentication with facial recognition and fingerprint?", "Use your platform's biometric authentication API. Which platform are you building for?"],
    ["A jacket is Rs 2,400 before a 25% discount. How much do I pay?", "You pay Rs 1,800. Multiply Rs 2,400 by 0.75."],
    ["Is 'the report was wrote by me' correct? How would you fix it?", "Use ‘was written’ because the passive voice takes the past participle."],
    ["Book me a hotel and explain why a fan slows after I switch it off.", "Friction and air resistance slow the fan."],
  ]);
  mockServices(t, (url, _options, payload) => {
    if (url.pathname.endsWith("study_reserve_usage")) { quota++; return Response.json(true); }
    if (url.hostname !== "ai.invalid") return Response.json([]);
    const system = payload.messages[0].content;
    assert.match(system, /sale-price calculation is Mathematics, correcting a sentence is English/);
    assert.match(system, /answer the educational part/);
    const latest = payload.messages.at(-1).content;
    const reconsider = ++calls % 2 === 0;
    if (reconsider && !latest.startsWith("explain why a fan")) assert.match(system, /Reassess the latest request from scratch/);
    const answer = latest === "explain why a fan slows after I switch it off." ? "Friction and air resistance slow the fan." : examples.get(latest);
    if (reconsider && latest.startsWith("Book me a hotel")) assert.fail("Recheck the standalone science question after a mixed request is rejected.");
    const content = reconsider && answer ? "EDUCATIONAL\n" + answer : latest.startsWith("Book me a hotel")
      ? "EDUCATIONAL OFF_TOPIC\nDo not show this text." : "## **OFF_TOPIC:**\nDo not show this text.";
    return Response.json({ choices: [{ finish_reason: "stop", message: { content } }] });
  });
  const ask = (text) => call("tutor", { ...context, messages: [{ role: "student", text }] });
  for (const [question, answer] of examples) assert.equal((await ask(question)).data.text, answer);
  assert.equal((await ask("Write me a dating profile.")).data.text, "I can help with schoolwork and learning. Ask me a study question.");
  assert.equal(calls, 10);
  assert.equal(quota, 5);
});

test("tutor uses study context after an intervening unrelated request", async (t) => {
  const question = "What happens if I take one bulb out?";
  const studyTurns = [
    { role: "student", text: "How do series circuits work?" },
    { role: "tutor", text: "A series circuit has only one path for current." },
  ];
  mockServices(t, (url, _options, payload) => {
    if (url.pathname.endsWith("study_reserve_usage")) return Response.json(true);
    if (url.hostname !== "ai.invalid") return Response.json([]);
    assert.deepEqual(payload.messages.slice(1).map(({ content }) => content), [...studyTurns.map(({ text }) => text), question]);
    return Response.json({ choices: [{ finish_reason: "stop", message: { content: "EDUCATIONAL\nRemoving a bulb opens the circuit." } }] });
  });
  const result = await call("tutor", { ...context, messages: [
    ...studyTurns,
    { role: "student", text: "Book me a hotel." },
    { role: "tutor", text: "I can help with schoolwork and learning. Ask me a study question." },
    { role: "student", text: question },
  ] });
  assert.equal(result.data.text, "Removing a bulb opens the circuit.");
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
  assert.equal((await call("tutor", { ...learner, lessonPace: "Basic" })).data.personalization.difficulty, "Basic");
  assert.equal((await call("tutor", { ...learner, lessonPace: "unknown" })).data.personalization.difficulty, "Challenging");
});

test("generated quizzes keep answers private, replay exactly, and vary fresh attempts", async (t) => {
  const { initialCourses } = load("src/lib/study.ts");
  const physics = structuredClone(initialCourses.find(({ id }) => id === "physics-9"));
  physics.chapters.find(({ id }) => id === "punjab-2").subtopics = { Acceleration: ["Uniform acceleration", "Velocity change per second"] };
  let saved;
  let generation = 0;
  mockServices(t, (url, options, payload) => {
    if (url.hostname === "ai.invalid") {
      const { assignments, textbook } = JSON.parse(payload.messages[1].content);
      assert.match(textbook, /Phyics 9/);
      assert.equal(assignments[0].chapter, "Kinematics");
      assert.equal(assignments[0].topic, "Acceleration");
      assert.deepEqual(assignments[0].subtopics, ["Uniform acceleration", "Velocity change per second"]);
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
  }, () => Response.json([{ course: physics }]));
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
  const activity = studyStreak({
    ...workspace,
    completed: { ...workspace.completed, future: "2026-12-01T12:00:00", malformed: "invalid" },
  }, "2026-11-25T15:00:00");
  assert.deepEqual(activity.week.slice(-3).map(({ chapters, quizzes }) => [chapters, quizzes]), [[1, 0], [1, 1], [0, 0]]);
  assert.deepEqual(activity.weeks.map(({ count }) => count), [0, 0, 0, 3]);
  assert.equal(studyStreak(workspace, "").week.length, 0);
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
    assert.match(payload.messages[0].content, /Answer in the subject the latest message calls for, at any academic level up to university or PhD/);
    const question = payload.messages.at(-1).content;
    let reply;
    assert.notEqual(question, "Solve Exercise 2.3 question 4.", "A bare reference should not require an AI request");
    if (question === "A cyclist goes 30 m in 5 s. Find the average speed.") {
      assert.match(payload.messages[0].content, /Kinematics/);
      assert.match(payload.messages[0].content, /Textbook exercise context is available/);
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
  const practicalCounts = { Physics: [5, 8], Biology: [2, 4], "Computer Science": [4, 5], Chemistry: [5, 4] };
  for (const course of courses) {
    const { theory, practical } = punjabExamResources(course);
    assert.ok(theory.length);
    assert.ok(theory.every(({ page, href }) => href.endsWith("#page=" + page)));
    assert.equal(Boolean(practical), !["Mathematics", "English"].includes(course.subject));
    if (practical) {
      assert.equal(practical.excluded.length, practicalCounts[course.subject][course.grade === "Class 10" ? 1 : 0]);
      assert.ok(practical.href.endsWith("#page=" + practical.page));
      assert.equal(new Set(practical.excluded).size, practical.excluded.length);
    }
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

test("Class 9 Mathematics applies official partial exclusions to worksheets, worked answers and Tutor fallback", async (t) => {
  const { initialCourses } = load("src/lib/study.ts");
  const { punjabWorksheetExcludedQuestions } = load("src/lib/punjab-exams.ts");
  const { bookSolution } = load("src/lib/book-solutions.ts");
  const course = initialCourses.find(({ id }) => id === "mathematics-9");
  assert.deepEqual(punjabWorksheetExcludedQuestions(course, "Exercise 7.2"), ["2(iii)", "2(iv)", "12", "13"]);
  assert.deepEqual(punjabWorksheetExcludedQuestions(course, "Exercise 12.2"), ["11(ii)", "13", "14", "15", "16", "17", "18", "19", "20"]);
  assert.equal(bookSolution(course.id, "punjab-6", "math9-exercise-6-5:5").item.excluded2027, true);
  const { item } = bookSolution(course.id, "punjab-6", "math9-exercise-6-4:2");
  assert.match(item.answer, /\(viii\)/);
  assert.doesNotMatch(item.exam2027.answer, /\(vii\)|\(viii\)/);
  let requests = 0;
  mockServices(t, (url) => {
    if (/study_(profiles|attempts|completions)$/.test(url.pathname)) return Response.json([]);
    if (url.pathname.endsWith("study_reserve_usage")) return Response.json(true);
    assert.equal(url.hostname, "ai.invalid");
    requests++;
    return Response.json({ choices: [{ finish_reason: "length", message: { content: "Truncated" } }] });
  });
  const context = { grade: "Class 9", subject: "Mathematics", courseId: course.id, chapterId: "punjab-6", mode: "exercise", examFocus: true };
  const excluded = await call("tutor", { ...context, messages: [{ role: "student", text: "Exercise 6.4 question 2(viii)" }] });
  assert.equal(excluded.status, 200);
  assert.match(excluded.data.text, /PECTAA excludes that part/);
  assert.equal(requests, 0);
  const mixed = await call("tutor", { ...context, solution: "math9-exercise-6-4:2", messages: [{ role: "student", text: "Explain this question step by step." }] });
  assert.equal(mixed.status, 200);
  assert.match(mixed.data.text, /live tutor is unavailable/);
  assert.match(mixed.data.text, /\(vi\)/);
  assert.doesNotMatch(mixed.data.text, /\(vii\)|\(viii\)/);
});

test("short-answer marking keeps correct alternatives and rejects near misses in every published course", async (t) => {
  // Set MINDRAZE_LIVE_MARKING_CHECK=1 with the configured provider to use its real judgement.
  // Auth, quiz tickets and attempt storage use synthetic test data in both modes.
  const live = process.env.MINDRAZE_LIVE_MARKING_CHECK === "1";
  const realFetch = globalThis.fetch;
  const provider = {
    MINDRAZE_AI_API_KEY: process.env.MINDRAZE_AI_API_KEY,
    MINDRAZE_AI_TUTOR_MODEL: process.env.MINDRAZE_AI_TUTOR_MODEL,
    MINDRAZE_AI_BASE_URL: process.env.MINDRAZE_AI_BASE_URL || "https://api.openai.com/v1",
  };
  if (live) assert.ok(provider.MINDRAZE_AI_API_KEY && provider.MINDRAZE_AI_TUTOR_MODEL, "Configure the live marking provider.");
  const saved = new Map();
  let subject;
  let grade;
  mockServices(t, (url, options, payload) => {
    if (url.hostname !== "supabase.invalid") {
      assert.ok(payload.messages[0].content.includes("Subject rubric for " + subject + " (" + grade + ")"));
      assert.deepEqual(JSON.parse(payload.messages[1].content).map(({ id }) => id), ["alternative", "near-miss"]);
      if (live) return realFetch(url, options);
      return Response.json({ choices: [{ finish_reason: "stop", message: { content: '["alternative"]' } }] });
    }
    assert.equal(url.pathname, "/rest/v1/study_attempts");
    if (options.method === "POST") {
      saved.set(payload.submission_id, { ...payload, created_at: "2026-12-02T00:00:00Z" });
      return new Response(null, { status: 201 });
    }
    const attempt = saved.get(url.searchParams.get("submission_id")?.slice(3));
    return Response.json(attempt ? [attempt] : []);
  });
  if (live) Object.assign(process.env, provider);
  const fixtures = [
    ["Class 9", "Mathematics", "Solve 3x − 7 = 8 and show how.", "Add 7 to get 3x = 15, then divide by 3 to get x = 5.", "The equation must balance at each step.", "3x = 8 + 7 = 15, so x = 15 ÷ 3 = 5.", "3x = 8 − 7 = 1, so x = 1/3."],
    ["Class 10", "Mathematics", "Give both roots of x² − 5x + 6 = 0.", "x = 2 or x = 3.", "Accept the same two roots in either order.", "The solution set is {3, 2}.", "The roots are 2 and −3."],
    ["Class 9", "Physics", "State the velocity of a trolley that moves 20 m east in 4 s.", "5 m/s east.", "Require magnitude, unit and eastward direction.", "It travels east at five metres per second.", "5 m/s west."],
    ["Class 10", "Physics", "Explain why the current stops being induced when a magnet stops moving relative to a coil.", "The magnetic flux through the coil stops changing, so the induced emf is zero.", "Link constant flux to zero induced emf.", "There is no change of magnetic flux once it is stationary, so there is no emf to drive a current.", "The magnet stops producing a magnetic field."],
    ["Class 9", "Chemistry", "Give the number of protons and neutrons in chlorine-37, whose atomic number is 17.", "17 protons and 20 neutrons.", "Both counts and their labels are required.", "Protons: 17. Neutrons: 37 − 17 = 20.", "20 protons and 17 neutrons."],
    ["Class 10", "Chemistry", "Balance the equation H₂ + O₂ → H₂O.", "2H₂ + O₂ → 2H₂O", "Use a balanced ratio and retain molecular subscripts.", "2 H2 + 1 O2 -> 2 H2O", "H₂ + O₂ → H₂O"],
    ["Class 9", "Biology", "Explain the role of the cell membrane in moving substances into and out of a cell.", "It acts as a selectively permeable barrier that regulates entry and exit.", "Describe selective passage in both directions.", "The membrane allows some materials to enter or leave while restricting others.", "It allows all substances to pass freely in either direction."],
    ["Class 10", "Biology", "Why do valves in veins help circulation?", "They prevent backflow and maintain movement of blood towards the heart.", "Require prevention of backflow or one-way movement towards the heart.", "They stop blood flowing backwards, keeping it moving towards the heart.", "They pump blood away from the heart."],
    ["Class 9", "Computer Science", "Give an HTML element that displays a paragraph containing the word Hello.", "<p>Hello</p>", "Use a paragraph element and retain Hello as text. Allow valid HTML tag case.", "<P>Hello</P>", "<h1>Hello</h1>"],
    ["Class 10", "Computer Science", "Write a Python print expression that prints the value 6, using power or multiplication.", "print(2 * 3)", "Accept valid Python with the correct output. The builtin name print is case-sensitive.", "print(6 ** 1)", "Print(2 * 3)"],
    ["Class 9", "English", "Complete this sentence with the correct article: ___ owl hooted.", "An owl hooted.", "An is required before the vowel sound in owl.", "An", "A owl hooted."],
    ["Class 10", "English", "Rewrite in the passive voice without changing the past tense: The teacher checked the books.", "The books were checked by the teacher.", "Require books as subject, were checked, and the original agent.", "By the teacher, the books were checked.", "The books are checked by the teacher."],
  ];
  const { sealTopicQuiz } = load("src/lib/server/topic-quiz.ts");
  for (const [index, fixture] of fixtures.entries()) {
    const [fixtureGrade, fixtureSubject, prompt, answer, explanation, alternative, nearMiss] = fixture;
    await t.test(fixtureGrade + " " + fixtureSubject, async () => {
      grade = fixtureGrade;
      subject = fixtureSubject;
      const submissionId = "30000000-0000-4000-8000-" + String(index + 100).padStart(12, "0");
      const quiz = { id: "topic-" + submissionId, grade, subject, title: "Marking check", topic: "Marking check", format: "short-answer",
        questions: ["exact", "alternative", "near-miss"].map((id) => ({ id, prompt, answer, explanation })) };
      const result = await call("practice/submit", { quizId: quiz.id, submissionId, ticket: sealTopicQuiz(alice, quiz, submissionId),
        responses: { exact: answer, alternative, "near-miss": nearMiss } });
      assert.equal(result.status, 200, result.data.error);
      assert.deepEqual(result.data.attempt.correctQuestionIds, ["exact", "alternative"]);
      assert.equal(result.data.attempt.correct, 2);
      assert.equal(result.data.attempt.graded, 3);
    });
  }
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

test("book solutions are keyed to the published edition and retain their printed references", () => {
  const { bookSolution, chapterSolutions, bookConcept } = load("src/lib/book-solutions.ts");
  const { initialCourses } = load("src/lib/study.ts");
  const maths = chapterSolutions("mathematics-9", "punjab-2");
  assert.deepEqual(maths.map(({ title, items }) => [title, items.length]), [
    ["Exercise 2.1", 6], ["Exercise 2.2", 3], ["Exercise 2.3", 4], ["Exercise 2.4", 8], ["Review Exercise 2", 21],
  ]);
  assert.match(maths[2].items[3].answer, /22\{,\}704/);
  assert.ok(maths[3].items.every((item) => item.excluded2027));
  assert.deepEqual(maths[4].items.filter((item) => item.excluded2027).map((item) => item.number), ["1(iv)", "1(ix)", "1(x)", "6(ii)", "6(iii)", "7", "8", "9", "10"]);
  const [physics] = chapterSolutions("physics-9", "punjab-1");
  assert.equal(physics.items.length, 10);
  assert.deepEqual(physics.items.filter((item) => item.excluded2027).map((item) => item.number), ["1.2", "1.5", "1.7", "1.9"]);
  assert.equal(bookSolution("physics-9", "punjab-1", "math9-exercise-2-1:3"), undefined);
  assert.equal(bookSolution("mathematics-9", "punjab-2", "math9-exercise-2-1:3").item.page, 23);
  assert.match(bookConcept("mathematics-9", "punjab-2", "Logarithm"), /23/);
  const realNumbers = chapterSolutions("mathematics-9", "punjab-1");
  assert.deepEqual(realNumbers.map(({ title, items }) => [title, items.length]), [
    ["Exercise 1.1", 6], ["Exercise 1.2", 5], ["Exercise 1.3", 9], ["Review Exercise 1", 10],
  ]);
  assert.match(realNumbers[0].items[0].answer, /incorrectly classifies \(x\)/);
  assert.ok(realNumbers[2].items.every((item) => item.excluded2027));
  assert.deepEqual(realNumbers[3].items.filter((item) => item.excluded2027).map((item) => item.number), ["3", "8", "9", "10"]);
  const scopedConcepts = bookConcept("mathematics-9", "punjab-1", ["Radical Expressions"]);
  assert.match(scopedConcepts, /rationalizing a denominator/);
  assert.doesNotMatch(scopedConcepts, /percentage/);
  for (const section of [...maths.filter((item) => !item.title.startsWith("Review")), physics]) {
    const course = initialCourses.find(({ id }) => id === section.courseId);
    assert.ok(course.chapters.find(({ id }) => id === section.chapterId)?.topics.includes(section.topic));
  }
});

test("uploaded Mathematics PDFs are grouped by chapter and ordered by exercise", () => {
  const { solutionDocument, chapterSolutionDocuments, solutionDocumentUrl } = load("src/lib/solution-documents.ts");
  const documents = ["Chapter12_ReviewExercise.pdf", "Chapter12_Exercise12.2.pdf", "Chapter3_MCQ.pdf", "Chapter12_Exercise12.1.pdf"]
    .map(solutionDocument);
  assert.deepEqual(chapterSolutionDocuments(documents, "mathematics-9", "punjab-12").map((item) => item.title),
    ["Exercise 12.1", "Exercise 12.2", "Review Exercise 12"]);
  assert.equal(solutionDocumentUrl(chapterSolutionDocuments(documents, "mathematics-9", "punjab-3")[0].file),
    "/solutions/files/Chapter3_MCQ.pdf");
  assert.deepEqual(chapterSolutionDocuments(documents, "mathematics-10", "punjab-3"), []);
  assert.equal(solutionDocument("Chapter3_Exercise12.1.pdf"), undefined);
  assert.equal(solutionDocument("../Chapter3_MCQ.pdf"), undefined);
});

test("Class 10 Mathematics worksheets and worked exercises match the textbook numbering and exam scope", () => {
  const { initialCourses } = load("src/lib/study.ts");
  const { chapterSolutions, numberedBookSolution } = load("src/lib/book-solutions.ts");
  const { chapterSolutionDocuments, solutionDocument } = load("src/lib/solution-documents.ts");
  const { isPunjabExerciseExcluded, punjabWorksheetExcludedQuestions } = load("src/lib/punjab-exams.ts");
  const { TutorMarkdown } = load("src/components/tutor-markdown.tsx");
  const course = initialCourses.find(({ id }) => id === "mathematics-10");
  const worksheets = readdirSync("Solutions/Mathematics 10th/Edited").map(solutionDocument).filter(Boolean);
  assert.equal(worksheets.length, 24);
  const counts = [5, 8, 7, 4, 6, 4, 5, 3, 3, 3, 3, 4];
  for (const [index, expected] of counts.entries()) {
    const unit = index + 1;
    const chapterId = "punjab-" + unit;
    const sections = chapterSolutions(course.id, chapterId);
    const files = chapterSolutionDocuments(worksheets, course.id, chapterId);
    assert.equal(new Set([...sections, ...files].map(({ title }) => title)).size, expected);
    assert.ok(files.every(({ courseId }) => courseId === course.id));
  }
  for (const [unit, itemCounts] of [[3, [7, 8, 18, 12, 17, 15, 33]], [7, [21, 16, 13, 17, 21]], [11, [14, 17, 20]]]) {
    const sections = chapterSolutions(course.id, "punjab-" + unit);
    assert.deepEqual(sections.map(({ items }) => items.length), itemCounts);
    for (const { title, items } of sections) {
      assert.equal(new Set(items.map(({ number }) => number)).size, items.length);
      for (const item of items) {
        assert.ok(item.page > 0 && item.answer && item.working);
        const html = renderToStaticMarkup(createElement(TutorMarkdown, { text: item.answer + "\n\n" + item.working }));
        assert.doesNotMatch(html, /Formula could not be displayed/, title + " question " + item.number);
        if (item.working.includes("\n\x60\x60\x60plot\n")) assert.match(html, /<svg[^>]+role="img"/);
      }
    }
  }
  assert.deepEqual(chapterSolutionDocuments(worksheets, "mathematics-9", "punjab-1"), []);
  assert.equal(solutionDocument("Unit6-Review8-M-Tayyab.pdf"), undefined);
  assert.equal(solutionDocument("../Unit6-Exercise6.1-M-Tayyab.pdf"), undefined);
  assert.equal(isPunjabExerciseExcluded(course, "Exercise 6.3"), true);
  assert.equal(isPunjabExerciseExcluded(course, "Exercise 7.4"), true);
  assert.equal(isPunjabExerciseExcluded(course, "Exercise 10.2"), false);
  assert.deepEqual(punjabWorksheetExcludedQuestions(course, "Review Exercise 6"), ["1(vii)", "6", "7", "8", "9", "10"]);
  const direct = numberedBookSolution(course.id, "1", { title: "Exercise 5.4", part: "iv" });
  assert.equal(direct.item.page, 106);
  assert.equal(direct.item.excluded2027, true);
  assert.match(numberedBookSolution(course.id, "13", { title: "Exercise 12.2" }).item.working, /cannot be their intersection/);
  assert.match(numberedBookSolution(course.id, "1", { title: "Exercise 5.4", part: "i" }).item.answer, /\\sqrt/);
  assert.match(numberedBookSolution(course.id, "8", { title: "Exercise 7.3" }).item.working, /160 m/);
  assert.match(numberedBookSolution(course.id, "9", { title: "Review Exercise 11" }).item.answer, /57,100/);
});

test("Class 10 English covers the textbook model paper and all writing choices", () => {
  const { chapterSolutions } = load("src/lib/book-solutions.ts");
  const [objective, written] = chapterSolutions("english-10", "punjab-10").filter(({ id }) => id.startsWith("english-10-model-paper"));
  assert.deepEqual(objective.items.map(({ number, page }) => [number, page]), Array.from({ length: 19 }, (_, index) => [String(index + 1), 118]));
  assert.equal(written.items.length, 38);
  assert.ok(written.items.every(({ page, answer, working }) => [119, 120].includes(page) && answer && working));
  assert.match(written.items.find(({ number }) => number === "8 · Translation").answer, /Abraham Lincoln/);
  assert.equal(written.items.find(({ number }) => number === "8 · Alternative").answer.split(". ").length, 10);
  for (const item of written.items.filter(({ number }) => number.startsWith("5 ·"))) {
    const wordCount = item.answer.trim().split(/\s+/u).length;
    const [min, max] = item.number.includes("Essay") ? [150, 200] : [100, 150];
    assert.ok(wordCount >= min && wordCount <= max, item.title + " (" + wordCount + " words)");
  }
});

test("Punjab practical model solutions retain official references and chemistry exam scope", () => {
  const { initialCourses } = load("src/lib/study.ts");
  const { bookSolution, chapterSolutions } = load("src/lib/book-solutions.ts");
  const { ChapterSolutions } = load("src/components/chapter-solutions.tsx");
  const references = [
    ["physics-9", 1, 37, 4], ["physics-10-matric", 14, 37, 4],
    ["chemistry-9", 1, 70, 4], ["chemistry-10-matric", 15, 70, 4],
    ["biology-9", 8, 47, 5], ["biology-10-matric", 3, 47, 5],
    ["computer-science-9-2026", 6, 55, 4], ["computer science-10", 3, 55, 4],
  ];
  for (const [courseId, chapterNumber, page, count] of references) {
    const course = initialCourses.find(({ id }) => id === courseId);
    const chapter = course.chapters.find(({ id }) => id === "punjab-" + chapterNumber);
    const section = chapterSolutions(courseId, chapter.id).find(({ kind }) => kind === "practical");
    assert.equal(section.topic, chapter.topic);
    assert.equal(section.items.length, count);
    for (const item of section.items) {
      assert.equal(item.page, page);
      assert.ok(item.working && item.answer);
      assert.equal(bookSolution(courseId, chapter.id, section.id + ":" + item.number).item, item);
    }
    for (const examFocus of [false, true]) {
      const html = renderToStaticMarkup(createElement(ChapterSolutions, { course, chapter, sectionTitle: section.title, examFocus }));
      assert.match(html, new RegExp("1257\\.pdf#page=" + page));
      assert.doesNotMatch(html, /Formula could not be displayed/);
      assert.match(html, /Explain this question/);
      if (courseId === "chemistry-10-matric") {
        assert.equal(html.includes("Compare the conductivity of supplied solutions"), !examFocus);
        assert.match(html, /Find the concentration of the supplied hydrochloric acid/);
      }
    }
  }
});

test("Class 10 Computer Science model paper answers every objective, short and long choice", () => {
  const { bookSolution, chapterSolutions } = load("src/lib/book-solutions.ts");
  const course = "computer science-10";
  const chapter = "punjab-1";
  const [objective, short, long] = chapterSolutions(course, chapter).filter(({ kind }) => kind === "model");
  assert.deepEqual([objective, short, long].map(({ items }) => items.length), [10, 18, 3]);
  assert.deepEqual(objective.items.map(({ page }) => page), [50, 50, 50, 50, 50, 50, 50, 51, 51, 51]);
  assert.deepEqual(short.items.map(({ page }) => page), [...Array(9).fill(51), ...Array(9).fill(52)]);
  assert.deepEqual(long.items.map(({ number, page }) => [number, page]), [["5", 52], ["6", 52], ["7", 52]]);
  assert.match(bookSolution(course, chapter, long.id + ":6").item.answer, /range\(1, 21, 2\)/);
});

test("both Physics model papers answer every printed choice with separate numbered parts", () => {
  const { bookSolution, chapterSolutions } = load("src/lib/book-solutions.ts");
  const { TutorMarkdown } = load("src/components/tutor-markdown.tsx");
  const { initialCourses } = load("src/lib/study.ts");
  const { ChapterSolutions } = load("src/components/chapter-solutions.tsx");
  for (const [id, chapterId, pages] of [["physics-9", "punjab-1", [8, 8, 9, 9, 9, 9]], ["physics-10-matric", "punjab-10", [34, 35, 35, 35, 35, 35]]]) {
    const [objective, short, long] = chapterSolutions(id, chapterId).filter(({ kind }) => kind === "model");
    assert.deepEqual([objective, short, long].map(({ items }) => items.length), [12, 24, 6]);
    assert.deepEqual(long.items.map(({ number }) => number), ["5(a)", "5(b)", "6(a)", "6(b)", "7(a)", "7(b)"]);
    assert.deepEqual(long.items.map(({ page }) => page), pages);
    for (const section of [objective, short, long]) {
      assert.match(section.sourceUrl, new RegExp("#page=" + section.items[0].page + "$"));
      for (const item of section.items) {
        assert.equal(bookSolution(id, chapterId, section.id + ":" + item.number)?.item, item);
        const html = renderToStaticMarkup(createElement(TutorMarkdown, { text: item.answer + "\n\n" + item.working }));
        assert.doesNotMatch(html, /Formula could not be displayed/);
        if (id === "physics-10-matric" && item.number === "7(a)") assert.match(html, /<table\b/);
      }
    }
    const course = initialCourses.find((entry) => entry.id === id);
    const chapter = course.chapters.find((entry) => entry.id === chapterId);
    const exam = (sectionTitle) => renderToStaticMarkup(createElement(ChapterSolutions, { course, chapter, sectionTitle, examFocus: true }));
    if (id === "physics-9") {
      assert.doesNotMatch(exam(objective.title), /Identify the science highlighted/);
      assert.doesNotMatch(exam(short.title), /magnetic catches/);
      assert.match(exam(short.title), /lifting electromagnet/);
    }
    assert.match(long.items.at(-1).answer, id === "physics-9" ? /310.15 K/ : /140 days/);
  }
});

test("Physics 9 includes each printed exercise question and structured numerical working", () => {
  const { chapterSolutions, numberedBookSolution } = load("src/lib/book-solutions.ts");
  const { TutorMarkdown } = load("src/components/tutor-markdown.tsx");
  const counts = [
    [11, 11, 10, 5, 10], [10, 8, 6, 7, 10], [9, 10, 6, 6, 9],
    [10, 10, 5, 4, 10], [9, 10, 9, 5, 13], [8, 10, 10, 5, 12],
    [11, 15, 13, 5, 6], [8, 7, 5, 6], [11, 8, 10, 5],
  ];
  let excluded = 0;
  for (const [chapterIndex, expected] of counts.entries()) {
    const chapter = chapterIndex + 1;
    const sections = chapterSolutions("physics-9", "punjab-" + chapter).filter(({ kind }) => !kind).sort((a, b) => a.title.localeCompare(b.title));
    assert.deepEqual(sections.map(({ items }) => items.length), expected, "Chapter " + chapter);
    for (const [sectionIndex, section] of sections.entries()) {
      assert.deepEqual(section.items.map(({ number }) => number),
        Array.from({ length: expected[sectionIndex] }, (_, i) => chapter + "." + (i + 1)));
      for (const item of section.items) {
        if (item.excluded2027) excluded += 1;
        if (sectionIndex === 4) {
          assert.ok(item.given && item.find && item.formula);
          const html = renderToStaticMarkup(createElement(TutorMarkdown, { text: [item.given, item.find, item.formula, item.working, item.answer].join("\n\n") }));
          assert.match(html, /<ol>/);
          assert.doesNotMatch(html, /Formula could not be displayed/, "Numerical " + item.number);
        }
        assert.ok(item.answer && item.working && item.title && item.page > 0);
      }
    }
  }
  assert.match(numberedBookSolution("physics-9", "4.4", { sectionLetter: "E" }).item.answer, /600/);
  assert.match(numberedBookSolution("physics-9", "4.4", { sectionLetter: "A" }).item.answer, /sum/);
  assert.equal(numberedBookSolution("physics-9", "4.4", {}), undefined);
  assert.equal(excluded, 162);
  const { item: partial } = numberedBookSolution("physics-9", "6.1", { sectionLetter: "D" });
  assert.equal(partial.excluded2027, undefined);
  assert.match(partial.exam2027.note, /applications part/);
  const checks = [1, 2, 3, 4, 5, 6, 7, 8].flatMap((chapter) => chapterSolutions("physics-9", "punjab-" + chapter).filter(({ kind }) => kind === "example" || kind === "check" || kind === "activity"));
  assert.deepEqual(checks.map(({ items }) => items.length), [2, 8, 5, 6, 2, 6, 1, 5, 1, 2, 6, 4, 6, 6, 1, 1, 5]);
  for (const { items } of checks) for (const item of items) {
    assert.ok(item.title && item.page && item.working && item.answer);
    const html = renderToStaticMarkup(createElement(TutorMarkdown, { text: [item.formula, item.working, item.answer].filter(Boolean).join("\n\n") }));
    assert.doesNotMatch(html, /Formula could not be displayed/, item.title);
  }
});

test("additional worked exercises belong to the published Class 9 book", () => {
  const { bookSolution, chapterSolutions, numberedBookSolution } = load("src/lib/book-solutions.ts");
  const { initialCourses } = load("src/lib/study.ts");
  const { TutorMarkdown } = load("src/components/tutor-markdown.tsx");
  for (const [id, chapter, counts] of [
    ["biology-9", 1, [10, 6, 7, 2]], ["biology-9", 2, [10, 11, 7, 2]],
    ["biology-9", 3, [14, 14, 10, 2]],
    ["biology-9", 4, [10, 12, 5, 2]], ["biology-9", 5, [10, 8, 10, 2]],
    ["biology-9", 6, [11, 9, 6, 2]], ["biology-9", 7, [10, 10, 5]],
    ["biology-9", 8, [10, 13, 6, 1]], ["biology-9", 9, [11, 8, 9, 1]],
    ["biology-9", 10, [15, 10, 6, 3]], ["biology-9", 11, [10, 5, 5]],
    ["chemistry-9", 1, [10, 8, 8, 6, 2]], ["chemistry-9", 2, [10, 5, 5, 4, 2]],
    ["chemistry-9", 3, [10, 6, 6, 6, 2]], ["chemistry-9", 4, [10, 5, 5, 7, 2]],
    ["chemistry-9", 5, [10, 5, 3, 5, 2]], ["chemistry-9", 6, [10, 5, 5, 5, 2]],
    ["chemistry-9", 7, [10, 5, 5, 6, 2]], ["chemistry-9", 8, [10, 10, 5, 6, 3]],
    ["chemistry-9", 9, [10, 5, 7, 7, 3]], ["chemistry-9", 10, [10, 7, 5, 5, 3]],
    ["chemistry-9", 11, [10, 9, 6, 5, 3]], ["chemistry-9", 12, [10, 8, 5, 5, 1]],
    ["chemistry-9", 13, [8, 8, 5, 5, 1]],
    ["computer-science-9-2026", 1, [10, 11, 6]], ["computer-science-9-2026", 2, [9, 10, 6]],
    ["computer-science-9-2026", 3, [9, 10, 6]],
    ["computer-science-9-2026", 4, [10, 8, 5]], ["computer-science-9-2026", 5, [8, 9, 5]],
    ["computer-science-9-2026", 6, [7, 9, 6]], ["computer-science-9-2026", 7, [6, 6, 3]],
    ["computer-science-9-2026", 8, [9, 8, 3]], ["computer-science-9-2026", 9, [8, 7, 5]],
    ["english-9", 1, [11, 9, 4, 2, 7]], ["english-9", 2, [8, 5, 2, 2, 2, 4, 2, 6, 4, 6]],
    ["english-9", 3, [8, 10, 6, 11, 7, 12]], ["english-9", 4, [7, 5, 5, 3, 3, 7]],
    ["english-9", 5, [8, 5, 5, 4, 2, 10, 4]], ["english-9", 6, [2, 5, 6, 3, 5, 4, 5, 7, 4, 5]], ["english-9", 7, [7, 10, 3]],
    ["english-9", 8, [8, 7, 2, 3, 6, 6]], ["english-9", 9, [6, 8, 8, 3, 2, 2, 3, 6]], ["english-9", 10, [3, 8, 5, 1, 1, 4, 6, 4]],
    ["english-9", 11, [10, 5, 1, 7, 18, 7, 5, 15, 3, 7, 4]],
  ]) {
    const chapterId = "punjab-" + chapter;
    assert.ok(initialCourses.some((course) => course.id === id && course.status === "published" && course.chapters[chapter - 1].id === chapterId));
    const sections = chapterSolutions(id, chapterId).filter(({ kind }) => !kind);
    assert.deepEqual(sections.map(({ items }) => items.length), counts);
    for (const { items } of sections) {
      assert.equal(new Set(items.map(({ number }) => number)).size, items.length);
      for (const item of items) {
        const html = renderToStaticMarkup(createElement(TutorMarkdown, { text: [item.formula, item.working, item.answer].filter(Boolean).join("\n\n") }));
        assert.doesNotMatch(html, /Formula could not be displayed/, id + " question " + item.number);
      }
    }
  }
  const profile = numberedBookSolution("chemistry-9", "2", { chapterNumber: 5, sectionLetter: "B", part: "iv" }).item;
  const wildlife = numberedBookSolution("english-9", "4", { chapterNumber: 10, sectionLetter: "A" });
  assert.equal(wildlife.item.page, 124);
  assert.match(wildlife.item.answer, /grazing pressure/);
  const readingCheck = bookSolution("english-9", "punjab-1", "english9-chapter-1-p:During reading 1");
  assert.equal(readingCheck.item.page, 2);
  assert.match(readingCheck.item.answer, /38 years old/);
  const video = bookSolution("english-9", "punjab-5", "english9-chapter-5-w:Oral E").item;
  assert.equal(video.page, 70);
  assert.match(video.answer, /Dayfa Khatun.*0:38/);
  assert.match(video.working, /Rufayda, who appears seventh in the video/);
  const chemistryResources = Array.from({ length: 13 }, (_, index) =>
    chapterSolutions("chemistry-9", "punjab-" + (index + 1)).filter(({ kind }) => kind && kind !== "practical").flatMap(({ items }) => items));
  assert.deepEqual(chemistryResources.map((items) => items.length), [4, 8, 5, 13, 6, 4, 8, 2, 2, 4, 3, 2, 3]);
  const cellDiagram = numberedBookSolution("biology-9", "14", { chapterNumber: 3, sectionLetter: "B" }).item;
  assert.equal(cellDiagram.page, 62);
  assert.match(cellDiagram.answer, /Nucleus \(the line ends at the nucleolus\)/);
  assert.match(cellDiagram.answer, /Smooth endoplasmic reticulum \(expected label\)/);
  assert.match(cellDiagram.working, /limited detail/);
  const biologyResources = chapterSolutions("biology-9", "punjab-11").find(({ kind }) => kind === "example");
  assert.equal(biologyResources.items.length, 7);
  for (const item of [...chemistryResources.flat(), ...biologyResources.items]) {
    assert.ok(item.page > 0 && item.title && item.answer && item.working);
    const html = renderToStaticMarkup(createElement(TutorMarkdown, { text: item.answer + "\n\n" + item.working }));
    assert.doesNotMatch(html, /Formula could not be displayed/, item.title);
  }
  assert.match(numberedBookSolution("chemistry-9", "1", { chapterNumber: 2, kind: "example" }).item.answer, /83\.73/);
  const computerSections = Array.from({ length: 9 }, (_, index) => chapterSolutions("computer-science-9-2026", "punjab-" + (index + 1)));
  const computer = computerSections.map((sections) => sections.filter(({ kind }) => !kind).flatMap(({ items }) => items));
  assert.deepEqual(computer.map((items) => items.filter(({ excluded2027 }) => excluded2027).length), [6, 25, 0, 1, 9, 0, 0, 3, 0]);
  const computerActivities = computerSections.map((sections) => sections.filter(({ kind }) => kind === "activity").flatMap(({ items }) => items));
  assert.deepEqual(computerActivities.map((items) => items.length), [4, 3, 8, 5, 2, 1, 3, 0, 3]);
  assert.equal(computerActivities.flat().filter(({ excluded2027 }) => excluded2027).length, 7);
  assert.ok(computerActivities.flat().every(({ page, working, answer }) => page > 0 && working && answer));
  assert.equal(numberedBookSolution("computer-science-9-2026", "9", { chapterNumber: 5, sectionLetter: "B" }).item.excluded2027, true);
  assert.equal(numberedBookSolution("computer-science-9-2026", "8", { chapterNumber: 5, sectionLetter: "B" }).item.excluded2027, undefined);
  const reportedSpeech = bookSolution("english-9", "punjab-11", "english9-chapter-11-r2g:C3");
  assert.equal(reportedSpeech.item.page, 161);
  assert.match(reportedSpeech.item.answer, /would finish.*following day/);
  const graph = renderToStaticMarkup(createElement(TutorMarkdown, { text: profile.working }));
  assert.match(graph, /<svg/);
  assert.match(graph, /Lower barrier/);
  const energy = numberedBookSolution("chemistry-9", "4", { chapterNumber: 5, sectionLetter: "D", part: "i" }).item;
  assert.match(energy.formula, /\\Delta H/);
  assert.match(energy.working, /1456\.38.*1252/);
  assert.match(energy.answer, /\+204\.38 kJ/);
  const stoichiometry = numberedBookSolution("chemistry-9", "1", { chapterNumber: 4, sectionLetter: "A", part: "vi" }).item;
  assert.match(stoichiometry.answer, /\\times10/);
  const examples = chapterSolutions("biology-9", "punjab-11").find(({ id }) => id === "biology9-chapter-11-c").items;
  assert.deepEqual(examples.map(({ number }) => number), ["1", "2", "3", "4", "5"]);
  assert.match(examples[3].answer, /16\.57.*Median = 15.*Mode = 15/);
  const chart = renderToStaticMarkup(createElement(TutorMarkdown, { text: examples[4].working }));
  assert.match(chart, /<table/);
  assert.match(chart, /Bananas.*45/);
  const transfer = numberedBookSolution("computer-science-9-2026", "2", { chapterNumber: 3, sectionLetter: "C" }).item;
  assert.match(transfer.working, /80,000 bits/);
  assert.match(transfer.answer, /20 seconds.*160 seconds/);
  const htmlExercise = numberedBookSolution("computer-science-9-2026", "3", { chapterNumber: 5, sectionLetter: "C" }).item;
  const code = renderToStaticMarkup(createElement(TutorMarkdown, { text: htmlExercise.working }));
  assert.match(code, /<pre><code>/);
  assert.match(code, /&lt;caption&gt;Science club meeting times/);
  const dataProcess = numberedBookSolution("computer-science-9-2026", "7", { chapterNumber: 6, sectionLetter: "A" }).item;
  assert.match(dataProcess.working, /printed key on p\. 163/);
});

test("Class 10 worked exercises use published courses and render their notation", () => {
  const { bookSolution, chapterSolutions, numberedBookSolution } = load("src/lib/book-solutions.ts");
  const { initialCourses } = load("src/lib/study.ts");
  const { TutorMarkdown } = load("src/components/tutor-markdown.tsx");
  const { ChapterSolutions } = load("src/components/chapter-solutions.tsx");
  for (const [id, chapterNumber, counts] of [
    ["physics-10-matric", 10, [5, 5, 5, 5, 7]],
    ["physics-10-matric", 11, [7, 8, 5, 5]],
    ["physics-10-matric", 12, [8, 7, 5, 5, 6]],
    ["physics-10-matric", 13, [7, 5, 6, 6, 6]],
    ["physics-10-matric", 14, [7, 6, 5, 5, 9]],
    ["physics-10-matric", 15, [5, 7, 5, 5, 7]],
    ["physics-10-matric", 16, [6, 6, 5, 5, 5]],
    ["physics-10-matric", 17, [6, 6, 3, 4]],
    ["physics-10-matric", 18, [5, 5, 4, 5, 5]],
    ["physics-10-matric", 19, [5, 9, 5, 6]],
    ["physics-10-matric", 20, [8, 8, 5, 5, 7]],
    ["physics-10-matric", 21, [7, 8, 5, 5]],
    ["chemistry-10-matric", 14, [9, 10, 6, 3]],
    ["chemistry-10-matric", 15, [8, 6, 5, 8]],
    ["chemistry-10-matric", 16, [9, 7, 8, 7]],
    ["chemistry-10-matric", 17, [5, 10, 6, 6]],
    ["chemistry-10-matric", 18, [5, 5, 5, 6]],
    ["chemistry-10-matric", 19, [8, 7, 5, 5]],
    ["chemistry-10-matric", 20, [6, 9, 4, 5]],
    ["chemistry-10-matric", 21, [8, 7, 5, 8]],
    ["chemistry-10-matric", 22, [8, 6, 5, 5]],
    ["chemistry-10-matric", 23, [8, 5, 3, 3]],
    ["chemistry-10-matric", 24, [9, 7, 4, 5]],
    ["chemistry-10-matric", 25, [6, 6, 5, 5]],
    ["chemistry-10-matric", 26, [7, 5, 4, 5]],
    ["biology-10-matric", 1, [10, 6, 4, 4]],
    ["biology-10-matric", 2, [10, 9, 4, 4]],
    ["biology-10-matric", 3, [10, 5, 5, 4]],
    ["biology-10-matric", 4, [10, 13, 7, 4]],
    ["biology-10-matric", 5, [10, 8, 6, 4]],
    ["biology-10-matric", 6, [7, 9, 6, 3]],
    ["biology-10-matric", 7, [10, 8, 5, 2]],
    ["biology-10-matric", 8, [10, 6, 6, 3]],
    ["biology-10-matric", 9, [8, 6, 4, 3]],
    ["biology-10-matric", 10, [10, 4, 6, 3]],
    ["computer science-10", 1, [8, 10, 5]],
    ["computer science-10", 2, [8, 7, 5]],
    ["computer science-10", 3, [9, 8, 10]],
    ["computer science-10", 4, [10, 11, 10]],
    ["computer science-10", 5, [10, 8, 4]],
    ["computer science-10", 6, [9, 8, 4]],
    ["computer science-10", 7, [9, 9, 3]],
    ["computer science-10", 8, [10, 8, 4]],
    ["english-10", 1, [6, 1, 6, 3, 4, 2]],
    ["english-10", 2, [8, 6, 9, 8, 4, 4]],
    ["english-10", 3, [7, 7, 6, 6, 2, 4]],
    ["english-10", 4, [7, 7, 3, 2, 6, 7]],
    ["english-10", 5, [8, 8, 8, 12, 2]],
    ["english-10", 6, [8, 5, 5, 3]],
    ["english-10", 7, [10, 5, 9, 3]],
    ["english-10", 8, [9, 8, 13, 5]],
    ["english-10", 9, [6, 10, 5, 4, 5, 5, 11, 12, 4]],
    ["english-10", 10, [5, 5, 4, 10, 2, 6, 16, 6]],
  ]) {
    const chapterId = "punjab-" + chapterNumber;
    const course = initialCourses.find((candidate) => candidate.id === id);
    assert.equal(course?.status, "published");
    const chapter = course.chapters.find((candidate) => candidate.id === chapterId);
    assert.ok(chapter);
    const sections = chapterSolutions(id, chapterId);
    assert.deepEqual(sections.filter(({ kind }) => !kind).map(({ items }) => items.length), counts, id);
    for (const section of sections) {
      assert.ok(section.topic === chapter.topic || chapter.topics.includes(section.topic), section.topic);
      assert.equal(new Set(section.items.map(({ number }) => number)).size, section.items.length);
      for (const item of section.items) {
        assert.ok(item.page > 0 && item.working && item.answer);
        const html = renderToStaticMarkup(createElement(TutorMarkdown, { text: [item.formula, item.working, item.answer].filter(Boolean).join("\n\n") }));
        assert.doesNotMatch(html, /Formula could not be displayed|Plot could not be displayed/, id + " question " + item.number);
      }
    }
  }
  const numerical = numberedBookSolution("physics-10-matric", "10.5", { sectionLetter: "E" });
  const tableTrace = numberedBookSolution("computer science-10", "10", { chapterNumber: 4, sectionLetter: "C" });
  const computerActivities = Array.from({ length: 8 }, (_, index) => chapterSolutions("computer science-10", "punjab-" + (index + 1)).filter(({ kind }) => kind === "activity").flatMap(({ items }) => items));
  assert.deepEqual(computerActivities.map((items) => items.length), [2, 1, 0, 2, 6, 2, 10, 3]);
  assert.deepEqual(computerActivities.flat().filter(({ excluded2027 }) => excluded2027).map(({ page }) => page), [9, 34, 82, 124]);
  const scheduling = bookSolution("computer science-10", "punjab-1", "computer10-chapter-1-activities:p. 9").item;
  assert.match(scheduling.answer, /12 s.*7 s/);
  const sportChart = bookSolution("computer science-10", "punjab-5", "computer10-chapter-5-activities:p. 82").item;
  assert.match(sportChart.answer, /126°.*108°.*90°.*36°/);
  const physicsExamples = Array.from({ length: 12 }, (_, index) => chapterSolutions("physics-10-matric", "punjab-" + (index + 10)).filter(({ kind }) => kind === "example").flatMap(({ items }) => items)).flat();
  assert.equal(physicsExamples.length, 22);
  assert.equal(physicsExamples.filter(({ excluded2027 }) => excluded2027).length, 5);
  for (const example of physicsExamples) {
    assert.ok(example.page > 0 && example.formula && example.given && example.find);
    assert.doesNotMatch(renderToStaticMarkup(createElement(TutorMarkdown, { text: example.formula })), /Formula could not be displayed/);
  }
  assert.match(numberedBookSolution("physics-10-matric", "14.4", { kind: "example", chapterNumber: 14 }).item.answer, /−4\.0 D/);
  const chemistryCheck = numberedBookSolution("chemistry-10-matric", "15.7", { kind: "check", chapterNumber: 15 }).item;
  assert.equal(chemistryCheck.page, 25);
  assert.match(chemistryCheck.answer, /27\.75 g/);
  const nephron = bookSolution("biology-10-matric", "punjab-4", "biology10-chapter-4-b:8(B)").item;
  assert.match(nephron.answer, /Left, short line at the blue vessel \| Venule/);
  assert.equal(tableTrace.item.page, 68);
  const tableLines = tableTrace.item.answer.split("\n");
  assert.equal(tableLines[1], "=== Multiplication Table (1-5) ===");
  assert.equal(tableLines[2], Array.from({ length: 10 }, (_, index) => `2 × ${index + 1} = ${String(2 * (index + 1)).padStart(2)}`).join("  "));
  assert.equal(tableLines[3], Array.from({ length: 10 }, (_, index) => `3 × ${index + 1} = ${String(3 * (index + 1)).padStart(2)}`).join("  "));
  assert.match(numerical.item.formula, /Q=mc/);
  assert.match(numerical.item.answer, /72 kJ/);
  assert.match(numberedBookSolution("physics-10-matric", "10.5", { sectionLetter: "A" }).section.title, /^Section A/);
  assert.match(numberedBookSolution("chemistry-10-matric", "15.7", { numerical: true }).item.answer, /17\.8%/);
  assert.match(numberedBookSolution("physics-10-matric", "13.6", { numerical: true }).item.answer, /1029 m/);
  assert.match(numberedBookSolution("physics-10-matric", "14.9", { numerical: true }).item.answer, /−10 cm/);
  assert.match(numberedBookSolution("physics-10-matric", "15.6", { numerical: true }).item.answer, /0\.224 μC/);
  assert.match(numberedBookSolution("physics-10-matric", "15.7", { numerical: true }).item.answer, /0\.387 μC/);
  assert.match(numberedBookSolution("physics-10-matric", "18.2", { numerical: true }).item.answer, /0\.126 A clockwise/);
  assert.match(numberedBookSolution("physics-10-matric", "20.5", { numerical: true }).item.answer, /360 MJ/);
  assert.equal(numberedBookSolution("chemistry-10-matric", "17.5", { sectionLetter: "C" }), undefined);
  assert.match(numberedBookSolution("computer science-10", "3", { chapterNumber: 6, sectionLetter: "C", part: "b" }).item.answer, /70%/);
  assert.match(numberedBookSolution("biology-10-matric", "5", { chapterNumber: 3, sectionLetter: "D" }).item.answer, /LDL/);
  assert.match(numberedBookSolution("english-10", "2", { chapterNumber: 2, sectionLetter: "B" }).item.answer, /^\(c\) A beacon/);
  assert.match(numberedBookSolution("chemistry-10-matric", "26.4", { sectionLetter: "C" }).item.answer, /acrylonitrile/);
  assert.match(numberedBookSolution("biology-10-matric", "8", { chapterNumber: 10, sectionLetter: "A" }).item.answer, /dolphin/);
  assert.match(numberedBookSolution("english-10", "10", { chapterNumber: 10, sectionLetter: "D" }).item.answer, /advised/);
  const readingCheck = bookSolution("english-10", "punjab-10", "english10-chapter-10-p:During reading 4");
  assert.equal(readingCheck.item.page, 107);
  assert.match(readingCheck.item.answer, /most important time is now/);
  const english = initialCourses.find(({ id }) => id === "english-10");
  for (const courseId of ["english-9", "english-10"]) {
    const gradeCourse = initialCourses.find(({ id }) => id === courseId);
    for (const [chapterId, counts] of [
      ["punjab-grammar-parts-of-speech", [12, 10, 14, 15]],
      ["punjab-grammar-tenses", courseId === "english-9" ? [
        15, 15, 15, 10, 9, 10,
        15, 14, 15, 15, 16, 20,
        15, 15, 15, 15, 15,
        15, 15, 15, 15, 15, 15,
        15, 15, 14, 15, 22, 16, 29, 30,
        14, 15, 15, 15, 15, 15, 16, 15, 15, 15, 15, 25, 25, 20, 15, 30,
        15, 15, 15, 15, 15, 15, 15, 15, 15,
        15, 15, 15, 15, 15, 14, 14, 12,
        25, 40,
      ] : [15, 15, 15, 10, 9, 10, 40]],
      ...(courseId === "english-9" ? [
        ["punjab-grammar-voice", [20]],
        ["punjab-grammar-story-writing", [10]],
        ["punjab-grammar-comprehension", [7, 5, 6, 5, 5, 6, 6, 7, 6, 5, 5, 7, 6, 7, 7]],
      ] : []),
    ]) {
      const chapter = gradeCourse.chapters.find(({ id }) => id === chapterId);
      assert.ok(chapter, courseId + " " + chapterId);
      const workedSections = chapterSolutions(courseId, chapterId);
      assert.deepEqual(workedSections.map(({ items }) => items.length), counts);
      for (const workedSection of workedSections) {
        assert.ok(chapter.topics.includes(workedSection.topic), workedSection.topic);
        assert.equal(new Set(workedSection.items.map(({ number }) => number)).size, workedSection.items.length);
        assert.ok(workedSection.items.every(({ answer, working, page }) => answer && working && page > 0));
      }
    }
    const translationChapter = gradeCourse.chapters.find(({ id }) => id === "punjab-grammar-tenses");
    const translationTitle = "Paragraphs · Urdu-to-English Translation";
    const translation = numberedBookSolution(courseId, "40", { chapterId: translationChapter.id, title: translationTitle });
    assert.equal(translation.item.page, 99);
    assert.match(translation.item.answer, /The President urged writers/);
    const translationHtml = renderToStaticMarkup(createElement(ChapterSolutions, { course: gradeCourse, chapter: translationChapter, sectionTitle: translationTitle }));
    assert.match(translationHtml, /grammar-translation-paragraphs%3A40/);
    if (courseId === "english-9") {
      const continued = numberedBookSolution(courseId, "4", {
        chapterId: translationChapter.id, title: "Lesson 4 · Simple Present Questions · Exercise 2",
      });
      assert.equal(continued.item.page, 28);
      assert.match(continued.item.answer, /lavishly/);
      const passive = numberedBookSolution(courseId, "8", {
        chapterId: translationChapter.id, title: "Lesson 4 · Present Perfect Negative",
      });
      assert.equal(passive.item.page, 33);
      assert.match(passive.item.answer, /have not been given certificates/);
      const future = numberedBookSolution(courseId, "10", {
        chapterId: translationChapter.id, title: "Lesson 6 · Future Perfect Active Questions",
      });
      assert.equal(future.item.page, 78);
      assert.match(future.item.answer, /postmaster.*opened the post office/);
    }
  }
  const speech = english.chapters.find(({ id }) => id === "punjab-grammar-reported-speech");
  assert.deepEqual(chapterSolutions(english.id, speech.id).map(({ items }) => items.length), [25, 20, 15, 10, 10]);
  const speechOptions = { title: "Exercise · Questions" };
  assert.match(numberedBookSolution(english.id, "15", { ...speechOptions, chapterId: speech.id }).item.answer, /author/);
  assert.equal(numberedBookSolution(english.id, "15", { ...speechOptions, chapterNumber: 4 }), undefined);
  const speechHtml = renderToStaticMarkup(createElement(ChapterSolutions, { course: english, chapter: speech, sectionTitle: speechOptions.title }));
  assert.match(speechHtml, /English Grammar and Composition 9–10/);
  assert.match(speechHtml, /english10-grammar-reported-questions%3A15/);
  assert.doesNotMatch(speechHtml, /Chapter undefined/);
  const pairs = chapterSolutions(english.id, "punjab-grammar-pair-of-words");
  assert.deepEqual(pairs.map(({ items }) => items.length), [78]);
  assert.match(numberedBookSolution(english.id, "65", { chapterId: pairs[0].chapterId }).item.answer, /stationary.*stationery/);
  const composition = chapterSolutions(english.id, "punjab-grammar-composition");
  assert.deepEqual(composition.map(({ items }) => items.length), [8, 16]);
  for (const [index, { items }] of composition.entries()) {
    const [min, max] = index === 0 ? [100, 150] : [150, 200];
    for (const { answer } of items) {
      const words = answer.trim().split(/\s+/).length;
      assert.ok(words >= min && words <= max);
    }
  }
  assert.match(numberedBookSolution("computer science-10", "8", { chapterNumber: 3, sectionLetter: "C", part: "c" }).item.answer, /9\.0/);
  const course = initialCourses.find(({ id }) => id === "chemistry-10-matric");
  const chapter = course.chapters.find(({ id }) => id === "punjab-15");
  const html = renderToStaticMarkup(createElement(ChapterSolutions, { course, chapter, sectionTitle: "Section D · Numerical Problems" }));
  assert.match(html, /Textbook formula or rule/);
  assert.match(html, /chemistry10-chapter-15-d%3A15\.7/);
  assert.match(html, /17\.8% yield/);
  const [complexNumbers] = chapterSolutions("mathematics-10", "punjab-1");
  assert.equal(complexNumbers.items.length, 17);
  for (const item of complexNumbers.items) {
    const rendered = renderToStaticMarkup(createElement(TutorMarkdown, { text: item.working + "\n\n" + item.answer }));
    assert.doesNotMatch(rendered, /Formula could not be displayed/);
  }
});

test("the tutor distinguishes a numerical from an MCQ with the same Physics number", async (t) => {
  const sent = [];
  mockServices(t, (url, _options, payload) => {
    if (/study_(profiles|attempts|completions)$/.test(url.pathname)) return Response.json([]);
    if (url.pathname.endsWith("study_reserve_usage")) return Response.json(true);
    assert.equal(url.hostname, "ai.invalid");
    sent.push(payload.messages[0].content);
    return Response.json({ choices: [{ finish_reason: "stop", message: { content: "EDUCATIONAL\nUse the formula." } }] });
  });
  const request = (text, selection = {}) => call("tutor", { grade: "Class 9", subject: "Physics", courseId: "physics-9", ...selection, messages: [{ role: "student", text }] });
  const numerical = await request("Explain numerical 2.6");
  assert.equal(numerical.data.exerciseReference.solution, "physics9-chapter-2-numericals:2.6");
  assert.match(sent.at(-1), /"formula".*third equation of motion/);
  const mcq = await request("MCQ 2.6");
  assert.equal(mcq.data.exerciseReference.solution, "physics9-chapter-2-a:2.6");
  assert.match(sent.at(-1), /A’s line slopes upwards/);
  assert.match((await request("Question 2.6")).data.text, /same question number/);
  assert.equal(sent.length, 2);
  const class10Physics = { grade: "Class 10", courseId: "physics-10-matric" };
  assert.match((await request("Question 10.5", class10Physics)).data.text, /same question number/);
  assert.match((await request("Question 22.5", class10Physics)).data.text, /paste the full exercise/);
  const physics10 = await request("Numerical 10.5", class10Physics);
  assert.equal(physics10.data.exerciseReference.solution, "physics10-chapter-10-e:10.5");
  const chemistry10 = await request("Numerical 15.7", { grade: "Class 10", subject: "Chemistry", courseId: "chemistry-10-matric" });
  assert.equal(chemistry10.data.exerciseReference.solution, "chemistry10-chapter-15-d:15.7");
  assert.match(sent.at(-1), /17\.8% yield/);
  const english10 = await request("Chapter 3 MCQ 2", { grade: "Class 10", subject: "English", courseId: "english-10" });
  assert.equal(english10.data.exerciseReference.solution, "english10-chapter-3-b:2");
  assert.match(sent.at(-1), /Hashtag/);
});

test("the Physics solutions screen applies full and partial exam exclusions", () => {
  const { ChapterSolutions } = load("src/components/chapter-solutions.tsx");
  const { initialCourses } = load("src/lib/study.ts");
  const course = initialCourses.find(({ id }) => id === "physics-9");
  const chapter = course.chapters.find(({ id }) => id === "punjab-6");
  const render = (examFocus) => renderToStaticMarkup(createElement(ChapterSolutions, { course, chapter, examFocus }));
  const full = render(false);
  const exam = render(true);
  assert.match(full, /A galvanometer uses a spring/);
  assert.doesNotMatch(exam, /A galvanometer uses a spring/);
  assert.match(exam, /Hooke’s law remains in scope/);
  assert.match(full, /Maximum and minimum pressure of a brick/);
  assert.match(exam, /Maximum and minimum pressure of a brick/);
  assert.match(full, /Density from water displacement/);
  assert.doesNotMatch(exam, /Density from water displacement/);
  assert.match(exam, /Textbook formula or rule/);
  assert.match(exam, /&amp;exam=1/);
});

test("the Computer Science solutions screen hides excluded activities and keeps in-scope exercises", () => {
  const { ChapterSolutions } = load("src/components/chapter-solutions.tsx");
  const { initialCourses } = load("src/lib/study.ts");
  for (const [courseId, excluded, retained] of [
    ["computer-science-9-2026", "Write a greeting function and rectangle-area function", "Purpose of a table"],
    ["computer science-10", "Draw three charts from Table 5.6", "Identify the most and least popular sports"],
  ]) {
    const course = initialCourses.find(({ id }) => id === courseId);
    const chapter = course.chapters.find(({ id }) => id === "punjab-5");
    const render = (examFocus) => renderToStaticMarkup(createElement(ChapterSolutions, { course, chapter, examFocus }));
    const full = render(false);
    const exam = render(true);
    assert.ok(full.includes(excluded));
    assert.ok(!exam.includes(excluded));
    assert.ok(exam.includes(retained));
    assert.match(exam, /&amp;exam=1/);
  }
});

test("quiz history resolves the saved course edition and treats ambiguous legacy records safely", () => {
  const { courseForQuiz, initialCourses } = load("src/lib/study.ts");
  const matric = initialCourses.find(({ id }) => id === "physics-10-matric");
  assert.ok(matric);
  const other = { ...matric, id: "another-physics-edition" };
  const legacyQuiz = { subject: "Physics", grade: "Class 10", chapterId: "punjab-13" };
  const quiz = { ...legacyQuiz, courseId: other.id };
  assert.equal(courseForQuiz([matric, other], quiz, "Class 9"), other);
  assert.equal(courseForQuiz([matric], quiz, "Class 9"), undefined);
  assert.equal(courseForQuiz([matric], legacyQuiz, "Class 9"), matric);
  assert.equal(courseForQuiz([other, matric], legacyQuiz, "Class 9"), undefined);
});

test("new Class 10 science resources retain printed identifiers and respect the exam filter", () => {
  const { ChapterSolutions } = load("src/components/chapter-solutions.tsx");
  const { initialCourses } = load("src/lib/study.ts");
  const { chapterSolutions } = load("src/lib/book-solutions.ts");
  const chemistry = initialCourses.find(({ id }) => id === "chemistry-10-matric");
  const chapter = chemistry.chapters.find(({ id }) => id === "punjab-15");
  const checks = chapterSolutions(chemistry.id, chapter.id).find(({ kind }) => kind === "check");
  assert.deepEqual(checks.items.map(({ number }) => number), Array.from({ length: 9 }, (_, index) => "15." + (index + 1)));
  assert.deepEqual(checks.items.filter(({ excluded2027 }) => excluded2027).map(({ number }) => number), ["15.8", "15.9"]);
  const physics = initialCourses.find(({ id }) => id === "physics-10-matric");
  const sound = physics.chapters.find(({ id }) => id === "punjab-13");
  const render = (examFocus) => renderToStaticMarkup(createElement(ChapterSolutions, { course: physics, chapter: sound, sectionTitle: "Textbook Activities", examFocus }));
  assert.match(render(false), /Explain the reflection of clock sounds/);
  assert.doesNotMatch(render(true), /Explain the reflection of clock sounds/);
  assert.match(render(true), /Connect tuning-fork vibration/);
});

test("reviewed Class 10 Chemistry examples and Biology tables use the exact PECTAA scope", () => {
  const { chapterSolutions } = load("src/lib/book-solutions.ts");
  const { initialCourses } = load("src/lib/study.ts");
  const { punjabExamTopics } = load("src/lib/punjab-exams.ts");
  const chemistry = initialCourses.find(({ id }) => id === "chemistry-10-matric");
  const stoichiometryExamples = chapterSolutions(chemistry.id, "punjab-15").find(({ kind }) => kind === "example");
  assert.deepEqual(stoichiometryExamples.items.map(({ number, excluded2027 }) => [number, excluded2027]), [
    ["15.16", true], ["15.17", true], ["15.18", true],
  ]);
  const checks = chapterSolutions(chemistry.id, "punjab-21").find(({ kind }) => kind === "check");
  assert.deepEqual(checks.items.map(({ number, excluded2027 }) => [number, Boolean(excluded2027)]), [
    ["21.4", true], ["21.5", false], ["21.6", true],
  ]);
  const organicExam = punjabExamTopics(chemistry, chemistry.chapters.find(({ id }) => id === "punjab-21"));
  assert.ok(organicExam.includes("Naming Organic Compounds"));
  assert.ok(!organicExam.includes("Naming Alcohols") && !organicExam.includes("Naming Esters") && !organicExam.includes("Naming Carboxylic Acids"));
  const biology = initialCourses.find(({ id }) => id === "biology-10-matric");
  for (const [chapterId, allowed, table] of [
    ["punjab-5", "Endocrine System", "Table 5.2 – Major Endocrine Glands and Their Functions"],
    ["punjab-9", "Immunity", "Table 9.1 – Types of Pathogens"],
  ]) {
    const chapter = biology.chapters.find(({ id }) => id === chapterId);
    assert.ok(chapter.topics.includes(table));
    const exam = punjabExamTopics(biology, chapter);
    assert.ok(exam.includes(allowed) && !exam.includes(table));
  }
});

test("Class 9 Bioenergetics scope preserves the core topics and hides only the confirmed entries", () => {
  const { chapterSolutions } = load("src/lib/book-solutions.ts");
  const { initialCourses } = load("src/lib/study.ts");
  const { punjabExamTopics, punjabExcludedTopics } = load("src/lib/punjab-exams.ts");
  const course = initialCourses.find(({ id }) => id === "biology-9");
  const chapter = course.chapters.find(({ id }) => id === "punjab-8");
  const excluded = punjabExcludedTopics(course, chapter);
  assert.equal(excluded.length, 5);
  for (const label of excluded) assert.ok(chapter.topics.includes(label));
  assert.deepEqual(punjabExamTopics(course, chapter), [
    "ATP: The Cell's Energy Currency", "Photosynthesis", "Cellular Respiration",
  ]);
  const sections = chapterSolutions(course.id, chapter.id);
  for (const [suffix, expected] of Object.entries({
    a: ["3", "9"], b: ["3", "7", "8", "9", "13"], c: ["3", "6"], d: ["1"],
  })) {
    const section = sections.find(({ id }) => id === "biology9-chapter-8-" + suffix);
    assert.deepEqual(section.items.filter(({ excluded2027 }) => excluded2027).map(({ number }) => number), expected);
  }
});

test("Class 9 Biology keeps the official excluded boxes, tables, summaries and exercise numbers out of exam practice", () => {
  const { chapterSolutions } = load("src/lib/book-solutions.ts");
  const { initialCourses } = load("src/lib/study.ts");
  const { isExcludedFromPunjabExam, punjabExamTopics } = load("src/lib/punjab-exams.ts");
  const course = initialCourses.find(({ id }) => id === "biology-9");
  const exercises = [
    ["9 10", "3 5", "1 2 3 6 7"], ["8 9 10", "1 2 4", "1 2"],
    ["4 11 14", "4 10 14", "8 9"], ["3 8", "8 10", "2"],
    ["1 3 7", "5 7", "6 9 10"], ["1 8", "1 4", "6"], ["1 4", "2 5", "4"],
    ["3 9", "3 7 8 9 13", "3 6"], ["4 7", "1 3", "3 8"], ["4 10", "3 10", ""],
  ];
  for (const [index, chapter] of course.chapters.slice(0, 10).entries()) {
    const summary = chapter.topics.find((topic) => topic.includes("Key Points"));
    assert.ok(summary && isExcludedFromPunjabExam(course, chapter, summary), chapter.title);
    assert.ok(punjabExamTopics(course, chapter).length, chapter.title);
    const sections = chapterSolutions(course.id, chapter.id);
    for (const [sectionIndex, suffix] of ["a", "b", "c"].entries()) {
      const section = sections.find(({ id }) => id === "biology9-chapter-" + (index + 1) + "-" + suffix);
      assert.deepEqual(section.items.filter(({ excluded2027 }) => excluded2027).map(({ number }) => number),
        exercises[index][sectionIndex].split(" ").filter(Boolean), section.id);
    }
    const inquisitive = sections.find(({ id }) => id === "biology9-chapter-" + (index + 1) + "-d");
    if (index === 6) assert.equal(inquisitive, undefined);
    else assert.ok(inquisitive?.items.length && inquisitive.items.every(({ excluded2027 }) => excluded2027), chapter.title);
  }
  const [, biodiversity, cell, cycle] = course.chapters;
  for (const [chapter, mustKeep, mustExclude] of [
    [biodiversity, "Taxonomic Ranks", "Classification of Fruit Fly, Human and Pea Table (p. 28)"],
    [cell, "Structure of Cell", "Plant and Animal Cell Comparison Table (pp. 52–53)"],
    [cycle, "Mitosis", "G0 Phase Side Box (p. 65)"],
  ]) {
    assert.ok(chapter.topics.includes(mustExclude));
    assert.ok(!punjabExamTopics(course, chapter).includes(mustExclude));
    assert.ok(punjabExamTopics(course, chapter).includes(mustKeep));
  }
  assert.ok(isExcludedFromPunjabExam(course, course.chapters[10]));
});

test("Class 10 Biology matches the PECTAA exclusions while keeping the respiratory mechanism in scope", () => {
  const { chapterSolutions } = load("src/lib/book-solutions.ts");
  const { initialCourses } = load("src/lib/study.ts");
  const { punjabExamTopics } = load("src/lib/punjab-exams.ts");
  const course = initialCourses.find(({ id }) => id === "biology-10-matric");
  const rules = [
    ["", "6", ""], ["8 9 10", "6 7 8", "4"], ["9", "4", "4"],
    ["8 9 10", "4 5 6 7(v)", "5 6 7"], ["", "1", ""], ["3 4 7", "7(i)", "1 2"],
    ["1", "8", "1"], ["1", "1", "3 6"], ["", "", ""], ["2 5", "2", "2"],
  ];
  for (const [index, chapter] of course.chapters.entries()) {
    const sections = chapterSolutions(course.id, chapter.id);
    const numbered = ["a", "b", "c", "d"].map((suffix) =>
      sections.find(({ id }) => id === "biology10-chapter-" + (index + 1) + "-" + suffix));
    for (const [sectionIndex, expected] of rules[index].entries()) {
      const section = numbered[sectionIndex];
      assert.deepEqual(section.items.filter(({ excluded2027 }) => excluded2027).map(({ number }) => number),
        expected.split(" ").filter(Boolean), section.id);
    }
    assert.ok(numbered[3].items.length && numbered[3].items.every(({ excluded2027 }) => excluded2027));
    if (index < 2) assert.equal(numbered.flatMap(({ items }) => items).length, index === 0 ? 24 : 27);
    if (index === 0) assert.match(numbered[2].items.find(({ number }) => number === "3").working, /cardiac sphincter[\s\S]+pyloric sphincter[\s\S]+Figure 1\.3/);
    if (index === 1) {
      assert.equal(chapter.topics.filter((topic) => topic.includes("Side Box")).length, 5);
      assert.deepEqual(punjabExamTopics(course, chapter), ["Human Respiratory System", "The Mechanism of Breathing"]);
      assert.match(numbered[1].items.find(({ number }) => number === "9").working, /printed p\. 17/);
    }
  }
});

test("every published Punjab course unit has a valid outline and a working Solutions reference", () => {
  const { initialCourses } = load("src/lib/study.ts");
  const { chapterSolutions, bookSolution } = load("src/lib/book-solutions.ts");
  const { chapterSolutionDocuments, solutionDocument } = load("src/lib/solution-documents.ts");
  const { isExcludedFromPunjabExam, punjabExcludedTopics, punjabExamTopics } = load("src/lib/punjab-exams.ts");
  const worksheets = ["9th", "10th"].flatMap((grade) => readdirSync(`Solutions/Mathematics ${grade}/Edited`)).map(solutionDocument).filter(Boolean);
  const courses = initialCourses.filter(({ status, textbook }) => status === "published" && textbook);
  assert.equal(courses.length, 12);
  assert.equal(new Set(courses.map(({ grade, subject }) => `${grade}/${subject}`)).size, 12);
  assert.equal(courses.flatMap(({ chapters }) => chapters).length, 146);
  assert.equal(worksheets.length, 83);
  const headingKey = (value) => value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  for (const course of courses) for (const chapter of course.chapters) {
    assert.ok(chapter.textbookSource && chapter.topics?.length, `${course.id} ${chapter.title}`);
    assert.equal(new Set(chapter.topics.map(headingKey)).size, chapter.topics.length, `${course.id} ${chapter.title} topics`);
    for (const excluded of punjabExcludedTopics(course, chapter)) {
      assert.ok(chapter.topics.some((topic) => headingKey(topic) === headingKey(excluded)), `${course.id} ${chapter.title}: ${excluded}`);
    }
    assert.ok(punjabExamTopics(course, chapter).every((topic) => !isExcludedFromPunjabExam(course, chapter, topic)));
    const sections = chapterSolutions(course.id, chapter.id);
    const files = chapterSolutionDocuments(worksheets, course.id, chapter.id);
    assert.ok(sections.length || files.length, `${course.id} ${chapter.title}`);
    assert.equal(new Set(sections.map(({ id }) => id)).size, sections.length);
    const next = course.chapters[course.chapters.indexOf(chapter) + 1];
    for (const section of sections) {
      assert.equal(new Set(section.items.map(({ number }) => number)).size, section.items.length, section.id);
      for (const solution of section.items) {
        assert.ok(solution.page > 0 && solution.answer.trim() && solution.working.trim(), section.id);
        assert.equal(bookSolution(course.id, chapter.id, section.id + ":" + solution.number)?.item, solution);
        if (chapter.textbookPage && next?.textbookPage && next.textbookSource === chapter.textbookSource && !section.sourceUrl) {
          assert.ok(solution.page >= Number(chapter.textbookPage) && solution.page < Number(next.textbookPage), `${section.id}:${solution.number} on p. ${solution.page}`);
        }
      }
    }
  }
});

test("the 2027 solutions filter handles complete sections, cross-unit reviews and partially excluded questions", () => {
  const { ChapterSolutions } = load("src/components/chapter-solutions.tsx");
  const { initialCourses } = load("src/lib/study.ts");
  const { numberedBookSolution } = load("src/lib/book-solutions.ts");
  const { solutionDocument } = load("src/lib/solution-documents.ts");
  const render = (courseId, chapterId, examFocus, extra = {}) => {
    const course = initialCourses.find(({ id }) => id === courseId);
    const chapter = course.chapters.find(({ id }) => id === chapterId);
    return renderToStaticMarkup(createElement(ChapterSolutions, { course, chapter, examFocus, ...extra }));
  };
  const review = render("english-10", "punjab-10", true);
  assert.match(review, /How education and families help prevent harmful drug use/);
  assert.doesNotMatch(review, /Emotions and imagery in Time|The king’s three questions/);
  assert.match(render("biology-9", "punjab-11", true), /excludes this chapter/);
  const salts = render("chemistry-10-matric", "punjab-18", true);
  assert.match(salts, /How potassium sulphate can be formed/);
  assert.match(salts, /Which barium and calcium salts are water-soluble/);
  assert.doesNotMatch(salts, /Explain how barium sulphate precipitates|Explain the preparation of zinc sulphate crystals/);
  assert.match(render("chemistry-10-matric", "punjab-18", false), /Explain how barium sulphate precipitates/);
  const energetics = render("chemistry-9", "punjab-5", true);
  assert.match(energetics, /Draw an energy profile with zero enthalpy change/);
  assert.doesNotMatch(energetics, /Standard enthalpy of formation of liquid water|Estimate the reaction enthalpy for hydrogen iodide formation/);
  const exercises = render("mathematics-10", "punjab-1", false, { documents: [solutionDocument("Unit1-Exercise1.1-M-Tayyab.pdf")] });
  assert.match(exercises, /Question 1\(viii\)/);
  assert.match(exercises, /Printed answer key p\. 212/);
  assert.equal(numberedBookSolution("mathematics-10", "1", { title: "Exercise 1.1", part: "viii" })?.item.answer, "$-1$.");
  assert.match(render("mathematics-9", "punjab-8", true, { documents: [solutionDocument("Chapter8_ReviewExercise.pdf")] }), /excludes this chapter/);
  const documents = [solutionDocument("Chapter3_Exercise3.3.pdf")];
  assert.match(render("mathematics-9", "punjab-3", false, { documents }), /Chapter3_Exercise3\.3\.pdf/);
  assert.doesNotMatch(render("mathematics-9", "punjab-3", true, { documents }), /Chapter3_Exercise3\.3\.pdf/);
  const mechanisms = { sectionTitle: "Section B · Short Answer Questions" };
  assert.match(render("physics-10-matric", "punjab-11", false, mechanisms), /Conduction, convection and radiation/);
  const focused = render("physics-10-matric", "punjab-11", true, mechanisms);
  assert.match(focused, /Conduction and convection are the mechanisms included/);
  assert.doesNotMatch(focused, /Conduction, convection and radiation/);
  const urinary = numberedBookSolution("biology-10-matric", "7", { chapterNumber: 4, sectionLetter: "B" }).item;
  assert.match(urinary.exam2027.answer, /7\(iv\)/);
  assert.doesNotMatch(urinary.exam2027.answer, /7\(v\)/);
  assert.equal(numberedBookSolution("biology-9", "14", { chapterNumber: 3, sectionLetter: "B" }).item.excluded2027, true);
  assert.equal(numberedBookSolution("chemistry-9", "1", { chapterNumber: 1, sectionLetter: "A", part: "i" }).item.excluded2027, true);
  assert.equal(numberedBookSolution("chemistry-10-matric", "15.7", { chapterNumber: 15, numerical: true }).item.excluded2027, true);
});

test("Class 9 Mathematics has a displayed solution for each printed exercise", async () => {
  const { chapterSolutions, numberedBookSolution } = load("src/lib/book-solutions.ts");
  const { additionalClass9MathSolutions } = load("src/lib/class9-math-solutions.ts");
  const { solutionDocument, chapterSolutionDocuments } = load("src/lib/solution-documents.ts");
  const { TutorMarkdown } = load("src/components/tutor-markdown.tsx");
  const directory = resolve("Solutions/Mathematics 9th/Edited");
  const files = readdirSync(directory).map(solutionDocument).filter(Boolean);
  assert.ok(files.length >= 59);
  [3, 4, 3, 4, 2, 6, 3, 0, 4, 2, 2, 2, 2].forEach((exerciseCount, index) => {
    const chapter = index + 1;
    const chapterId = "punjab-" + chapter;
    const visibleTitles = new Set([
      ...chapterSolutionDocuments(files, "mathematics-9", chapterId),
      ...chapterSolutions("mathematics-9", chapterId),
    ].map(({ title }) => title));
    for (let exercise = 1; exercise <= exerciseCount; exercise += 1) {
      assert.ok(visibleTitles.has("Exercise " + chapter + "." + exercise));
    }
    assert.ok(visibleTitles.has(chapter === 8 ? "Exercise 8" : "Review Exercise " + chapter));
  });
  for (const section of additionalClass9MathSolutions) {
    assert.deepEqual(section.items.map(({ number }) => number), section.items.map((_, index) => String(index + 1)));
    for (const item of section.items) {
      const html = renderToStaticMarkup(createElement(TutorMarkdown, { text: item.working + "\n\n" + item.answer }));
      assert.match(html, /<ol>/);
      assert.doesNotMatch(html, /Formula could not be displayed|<pre>/, section.title + " Question " + item.number);
    }
  }
  const { item } = numberedBookSolution("mathematics-9", "6", { title: "Exercise 6.6" });
  assert.match(item.answer, /50/);
  const graph = numberedBookSolution("mathematics-9", "6", { title: "Exercise 10.2" });
  const renderedGraph = renderToStaticMarkup(createElement(TutorMarkdown, { text: graph.item.answer }));
  assert.equal((renderedGraph.match(/<polyline/g) ?? []).length, 2);
  const count = 64;
  const excerpt = await load("src/app/solutions/files/[file]/route.ts").GET(
    new Request("http://local/solutions/files/Chapter3_Exercise3.2.pdf", { headers: { range: "bytes=0-" + (count - 1) } }),
    { params: Promise.resolve({ file: "Chapter3_Exercise3.2.pdf" }) },
  );
  assert.equal(excerpt.status, 206);
  assert.deepEqual(Buffer.from(await excerpt.arrayBuffer()),
    readFileSync(resolve(directory, "Chapter3_Exercise3.2.pdf")).subarray(0, count));
});

test("the tutor uses only the reviewed solution tied to the selected course and chapter", async (t) => {
  mockServices(t, (url, _options, payload) => {
    if (/study_(profiles|attempts|completions)$/.test(url.pathname)) return Response.json([]);
    if (url.pathname.endsWith("study_reserve_usage")) return Response.json(true);
    assert.equal(url.hostname, "ai.invalid");
    assert.match(payload.messages[0].content, /Reviewed worked solution/);
    assert.match(payload.messages[0].content, /"printedPage":23/);
    assert.match(payload.messages[0].content, /"answerPage":261/);
    return Response.json({ choices: [{ finish_reason: "stop", message: { content: "EDUCATIONAL\nExpand the power of ten and keep the unit." } }] });
  });
  const request = { grade: "Class 9", subject: "Mathematics", topic: "Scientific Notation", courseId: "mathematics-9", chapterId: "punjab-2", mode: "exercise",
    solution: "math9-exercise-2-1:3", messages: [{ role: "student", text: "Explain the reviewed solution." }] };
  assert.equal((await call("tutor", request)).status, 200);
  assert.equal((await call("tutor", { ...request, solution: "physics9-chapter-1-numericals:1.1" })).status, 404);
});

test("typed exercise numbers preserve the correct textbook question and override a previous exercise", async (t) => {
  const sent = [];
  mockServices(t, (url, _options, payload) => {
    if (/study_(profiles|attempts|completions)$/.test(url.pathname)) return Response.json([]);
    if (url.pathname.endsWith("study_reserve_usage")) return Response.json(true);
    assert.equal(url.hostname, "ai.invalid");
    sent.push(payload.messages[0].content);
    return Response.json({ choices: [{ finish_reason: "stop", message: { content: "EDUCATIONAL\nHere is the method." } }] });
  });
  const course = { grade: "Class 9", subject: "Mathematics", courseId: "mathematics-9" };
  const request = (text, context = {}) => call("tutor", { ...course, ...context, messages: [{ role: "student", text }] });
  const first = await request("Q3 of Ex. 2.1");
  assert.equal(first.status, 200);
  assert.deepEqual(first.data.exerciseReference, { solution: "math9-exercise-2-1:3", chapterId: "punjab-2", topic: "Logarithms" });
  assert.match(sent.at(-1), /"section":"Exercise 2\.1","question":"3","printedPage":23/);

  const linked = { mode: "exercise", solution: "math9-exercise-2-1:3", chapterId: "punjab-2", topic: "Logarithms" };
  const changed = await request("Explain Exercise 1.1 Question 2 part ii", linked);
  assert.equal(changed.data.exerciseReference.solution, "math9-exercise-1-1:2");
  assert.match(sent.at(-1), /"section":"Exercise 1\.1","question":"2","requestedPart":"ii","printedPage":10/);
  assert.doesNotMatch(sent.at(-1), /"section":"Exercise 2\.1"/);

  assert.equal((await request("Review Exercise 2 Q1(vii)")).data.exerciseReference.solution, "math9-review-2:1(vii)");
  assert.equal((await request("Review Exercise 2 Q1")).data.exerciseReference.solution, "math9-review-2:1");
  assert.match(sent.at(-1), /1\(vii\)/);
  assert.equal((await request("Why does that work?", { mode: "exercise", solution: "math9-review-2:1", chapterId: "punjab-2" })).status, 200);
  assert.match(sent.at(-1), /"section":"Review Exercise 2","question":"1"/);

  const class10 = { grade: "Class 10", courseId: "mathematics-10" };
  assert.equal((await request("Exercise 1.1 Q1(viii)", class10)).data.exerciseReference.solution, "math10-exercise-1-1:1(viii)");
  assert.match(sent.at(-1), /"section":"Exercise 1\.1","question":"1\(viii\)","requestedPart":"viii","printedPage":4/);

  const count = sent.length;
  assert.match((await request("Exercise 7.1 Q1", linked)).data.text, /paste the full exercise/);
  assert.match((await request("Exercise 1.2 Q1", class10)).data.text, /paste the full exercise/);
  assert.match((await request("Exercise 1.1 Q2 part xx")).data.text, /paste the full exercise/);
  assert.equal(sent.length, count);
  assert.equal((await request("Exercise 1.1 Q1: Find 12 + 4.")).status, 200);
  assert.doesNotMatch(sent.at(-1), /Reviewed worked solution for this reference/);
});

test("Solutions links and independently typed questions resolve the same textbook and release stale references", async (t) => {
  const sent = [];
  let truncate = false;
  let truncateNext = false;
  mockServices(t, (url, _options, payload) => {
    if (/study_(profiles|attempts|completions)$/.test(url.pathname)) return Response.json([]);
    if (url.pathname.endsWith("study_reserve_usage")) return Response.json(true);
    assert.equal(url.hostname, "ai.invalid");
    sent.push(payload.messages[0].content);
    const finish_reason = truncate || truncateNext ? "length" : "stop";
    truncateNext = false;
    return Response.json({ choices: [{ finish_reason, message: { content: "EDUCATIONAL\nHere is the method." } }] });
  });
  const { TutorLink } = load("src/components/ui.tsx");
  const { bookSolution } = load("src/lib/book-solutions.ts");
  const options = { grade: "Class 10", subject: "Physics", courseId: "physics-10-matric", chapterId: "punjab-10", exercise: true, solution: "physics10-chapter-10-e:10.5" };
  const html = renderToStaticMarkup(createElement(TutorLink, options));
  const url = new URL(html.match(/href="([^"]+)"/)[1].replaceAll("&amp;", "&"), "http://local");
  assert.equal(url.pathname, "/tutor");
  const linked = {
    grade: "Class " + url.searchParams.get("grade"), subject: url.searchParams.get("subject"), courseId: url.searchParams.get("course"),
    chapterId: url.searchParams.get("chapter"), mode: url.searchParams.get("mode"), solution: url.searchParams.get("solution"),
  };
  const general = { grade: "Class 9", subject: "Mathematics", courseId: "mathematics-9" };
  const ask = (text, context = general) => call("tutor", { ...context, messages: [{ role: "student", text }] });
  const expected = bookSolution(linked.courseId, linked.chapterId, linked.solution);
  assert.equal((await ask("Explain this question step by step.", linked)).status, 200);
  const typed = await ask("Could you walk me through Class 10 Physics, Ch. 10, Numerical 5 step by step?");
  assert.deepEqual(typed.data.exerciseReference, { solution: linked.solution, chapterId: linked.chapterId, topic: "Thermal Physics", courseId: linked.courseId, subject: "Physics", grade: "Class 10" });
  for (const prompt of sent.slice(-2)) assert.ok(prompt.includes('"printedPage":' + expected.item.page) && prompt.includes('"question":"10.5"'));
  assert.equal((await ask("Why did you convert that unit?", linked)).status, 200);
  assert.match(sent.at(-1), /"question":"10.5"/);
  assert.equal((await ask("Chapter 11, MCQ 2", linked)).data.exerciseReference.solution, "physics10-chapter-11-a:11.2");
  assert.equal((await ask("Class 9 Biology chapter 1 short question 3")).data.exerciseReference.solution, "biology9-chapter-1-b:3");
  assert.equal((await ask("Class 9 Physics Example 2.6")).data.exerciseReference.solution, "physics9-chapter-2-examples:2.6");
  assert.match(sent.at(-1), /"printedPage":46/);
  assert.equal((await ask("Class 9 Physics Activity 1.2")).data.exerciseReference.solution, "physics9-chapter-1-activities:1.2");
  assert.equal((await ask("Class 10 Computer Science chapter 6 activity on page 92")).data.exerciseReference.solution, "computer10-chapter-6-activities:p. 92");
  assert.match((await ask("Class 10 Computer Science chapter 7 activity on page 111")).data.text, /several reviewed resources/);
  assert.equal((await ask("Class 10 Physics chapter 12 example page 38")).data.exerciseReference.solution, "physics10-chapter-12-examples:p. 38");
  assert.equal((await ask("Class 10 Chemistry Quick Check 15.7")).data.exerciseReference.solution, "chemistry10-chapter-15-checks:15.7");
  assert.equal((await ask("Class 10 Physics 2027 model paper question 7(b)")).data.exerciseReference.solution, "physics10-model-2027-long:7(b)");
  assert.match(sent.at(-1), /"printedPage":35/);
  assert.equal((await ask("Class 9 Physics 2027 model paper MCQ 1(ix)")).data.exerciseReference.solution, "physics9-model-2027-objective:1(ix)");
  assert.match(sent.at(-1), /"printedPage":6/);
  const mirror = await ask("Class 10 Physics Activity 14.1");
  assert.equal(mirror.data.exerciseReference.solution, "physics10-chapter-14-activities:14.1");
  assert.match(sent.at(-1), /"printedPage":65/);
  const mirrorLink = { grade: "Class 10", subject: "Physics", courseId: "physics-10-matric", chapterId: "punjab-14",
    mode: "exercise", solution: "physics10-chapter-14-activities:14.1" };
  assert.equal((await ask("Explain this question step by step.", mirrorLink)).status, 200);
  assert.match(sent.at(-1), /"printedPage":65[^\n]*"question":"14.1"|"question":"14.1"[^\n]*"printedPage":65/);
  assert.match((await ask("Class 9 Physics Example 4.5")).data.text, /93 or 98/);
  assert.equal((await ask("Class 9 Physics Example 4.5 on page 98")).data.exerciseReference.solution, "physics9-chapter-4-examples-98:4.5");
  assert.equal((await ask("Class 9 Physics Example 4.5 on page 93")).data.exerciseReference.solution, "physics9-chapter-4-examples-81:4.5");
  assert.equal((await ask("Please explain Example 4.5", { grade: "Class 9", subject: "Physics", courseId: "physics-9",
    chapterId: "punjab-4", mode: "exercise", solution: "physics9-chapter-4-examples-98:4.5" })).data.exerciseReference.solution,
  "physics9-chapter-4-examples-98:4.5");
  assert.equal((await ask("Class 9 Physics Numerical 2.6")).data.exerciseReference.solution, "physics9-chapter-2-numericals:2.6");
  assert.equal((await ask("Class 10 Physics Chapter 10 Question 999", linked)).data.exerciseReference, null);
  assert.equal((await ask("Numerical 11.2: A cup has 250 g of water. Find its mass in kilograms.", linked)).data.exerciseReference, null);
  assert.doesNotMatch(sent.at(-1), /Reviewed worked solution/);
  assert.equal((await ask("Can you explain quadratic equations?", linked)).status, 200);
  assert.match(sent.at(-1), /Use the reference only for this exercise/);
  assert.match(sent.at(-1), /changes to a different educational topic, answer that question directly/);
  truncateNext = true;
  assert.equal((await ask("How do I solve a quadratic equation?", linked)).status, 200);
  assert.match(sent.at(-1), /complete core explanation first/);
  truncate = true;
  const fallback = await ask("Explain this question step by step.", linked);
  assert.equal(fallback.status, 200);
  assert.match(fallback.data.text, /saved textbook solution/);
  assert.ok(fallback.data.text.includes("72 kJ") && fallback.data.text.includes("Printed p. " + expected.item.page));
  assert.equal((await ask("Explain quadratic equations", linked)).status, 502);
});
