import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { randomUUID } from "node:crypto";

async function check() {
  if (existsSync(".env.local")) loadEnvFile(".env.local");
  const required = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SECRET_KEY"];
  const missing = required.filter((key) => !process.env[key]?.trim());
  if (missing.length) throw new Error("Set these values in .env.local: " + missing.join(", "));

  const [projectUrl, publishableKey, secretKey] = required.map((key) => process.env[key].trim());
  if (publishableKey.startsWith("sb_secret_") || secretKey.startsWith("sb_publishable_") || publishableKey === secretKey) {
    throw new Error("Use the publishable key for the browser and the separate secret or service-role key for the server.");
  }
  const url = URL.parse(projectUrl);
  const loopback = url && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (!url || url.username || url.password || url.search || url.hash || url.pathname !== "/" ||
      !(url.protocol === "https:" || (url.protocol === "http:" && loopback))) {
    throw new Error("Use the Supabase Project URL from the Connect dialog, without an API path.");
  }

  async function request(path, headers, method = "GET", data) {
    try {
      return await fetch(new URL(path, url), {
        method,
        headers: data === undefined ? headers : { ...headers, "Content-Type": "application/json" },
        body: data === undefined ? undefined : JSON.stringify(data),
        redirect: "error",
        signal: AbortSignal.timeout(10000),
      });
    } catch {
      throw new Error("Could not reach the Supabase project. Check the Project URL and your connection.");
    }
  }

  const auth = await request("/auth/v1/settings", { apikey: publishableKey });
  if (!auth.ok) throw new Error("Supabase Auth rejected the request (HTTP " + auth.status + "). Check the project URL and publishable key.");
  console.log("Supabase Auth accepted the publishable key.");

  const serverHeaders = { apikey: secretKey };
  if (!secretKey.startsWith("sb_secret_")) serverHeaders.Authorization = "Bearer " + secretKey;
  const privateTables = ["study_profiles", "study_enrollments", "study_completions", "study_notes", "study_note_images",
    "study_note_documents", "study_sets", "study_attempts", "study_note_attempts", "study_usage", "study_course_overrides"];
  const browserHeaders = { apikey: publishableKey };
  const failures = [];
  for (const table of privateTables) {
    const path = "/rest/v1/" + table + "?select=*&limit=0";
    const [server, browser] = await Promise.all([request(path, serverHeaders), request(path, browserHeaders)]);
    if (!server.ok) {
      const code = (await server.json().catch(() => null))?.code;
      failures.push(table + (code === "PGRST205" || code === "42P01"
        ? " is unavailable to the server. Check its migration and Data API grants."
        : " could not be queried with the server key (HTTP " + server.status + ")."));
    }
    if (![401, 403].includes(browser.status)) {
      failures.push(table + (browser.ok ? " is directly accessible with the publishable key. Review its grants."
        : " returned unexpected HTTP " + browser.status + " in the publishable-key check."));
    }
  }
  if (failures.length) throw new Error(failures.join("\n"));
  console.log("The server can query all " + privateTables.length + " study tables with a zero-row limit.");
  console.log("The publishable key has no direct access to those study tables.");

  if (process.env.NEXT_PUBLIC_MINDRAZE_BACKEND !== "true") {
    throw new Error("Set NEXT_PUBLIC_MINDRAZE_BACKEND=true and restart Next.js to enable the built-in study API.");
  }
  if (process.argv.includes("--check-computer-science")) {
    await checkComputerScience(request, serverHeaders);
  }
}

async function checkComputerScience(request, headers) {
  const subject = "Computer Science";
  const disposableId = randomUUID();
  const email = `mindrazetest-${disposableId}@example.com`;
  let cleanupId = disposableId;
  const failures = [];

  try {
    const created = await request("/auth/v1/admin/users", headers, "POST", {
      id: disposableId, email, email_confirm: true,
    });
    if (!created.ok) {
      if (created.status < 500) cleanupId = null;
      throw new Error(`Could not create the disposable study account (HTTP ${created.status}).`);
    }
    const account = await created.json();
    if (account.email === email && typeof account.id === "string" && /^[0-9a-f-]{36}$/i.test(account.id)) {
      cleanupId = account.id;
    }
    if (account.id !== cleanupId || account.email !== email) {
      throw new Error("Supabase did not confirm the disposable study account.");
    }

    const checks = [
      ...["Class 9", "Class 10"].map((grade) => ({
        table: "study_attempts",
        label: grade + " quiz result",
        data: {
          student_id: account.id, submission_id: randomUUID(), quiz_id: "launch-probe",
          grade, subject, topic: "Launch readiness check", correct: 1, graded: 1, responses: [],
        },
      })),
      {
        table: "study_notes",
        label: "Notes Studio note",
        data: {
          student_id: account.id, subject, title: "Launch readiness check",
          pages: [{ number: 1, text: "Disposable launch readiness check." }],
        },
      },
    ];
    for (const { table, label, data } of checks) {
      const result = await request("/rest/v1/" + table, { ...headers, Prefer: "return=representation" }, "POST", data);
      if (!result.ok) {
        const error = await result.json().catch(() => null);
        const oldConstraint = error?.code === "23514" && error?.message?.includes(table + "_subject_check");
        failures.push(oldConstraint
          ? label + " uses the old subject constraint. Apply 20261126102643_computer_science_subject.sql."
          : label + " could not be saved (HTTP " + result.status + ").");
        continue;
      }
      const [saved] = await result.json();
      if (saved?.subject !== subject || saved?.student_id !== account.id || (data.grade && saved?.grade !== data.grade)) {
        failures.push(label + " was not returned with the expected owner and subject.");
      } else {
        console.log(label + " accepted Computer Science.");
      }
    }
  } catch (error) {
    failures.push(error.message);
  } finally {
    if (cleanupId) {
      try {
        const deleted = await request("/auth/v1/admin/users/" + cleanupId, headers, "DELETE");
        if (!deleted.ok && deleted.status !== 404) throw new Error();
      } catch {
        failures.push("Could not remove the disposable study account. Check Auth Users for account " + cleanupId + ".");
      }
    }
  }
  if (failures.length) throw new Error(failures.join("\n"));
}

try {
  await check();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
