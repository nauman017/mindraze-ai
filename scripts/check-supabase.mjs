import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";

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

  async function request(path, headers) {
    try {
      return await fetch(new URL(path, url), { headers, redirect: "error", signal: AbortSignal.timeout(10000) });
    } catch {
      throw new Error("Could not reach the Supabase project. Check the Project URL and your connection.");
    }
  }

  const auth = await request("/auth/v1/settings", { apikey: publishableKey });
  if (!auth.ok) throw new Error("Supabase Auth rejected the request (HTTP " + auth.status + "). Check the project URL and publishable key.");
  console.log("Supabase Auth accepted the publishable key.");

  const profiles = "/rest/v1/study_profiles?select=student_id&limit=0";
  const serverHeaders = { apikey: secretKey };
  if (!secretKey.startsWith("sb_secret_")) serverHeaders.Authorization = "Bearer " + secretKey;
  const server = await request(profiles, serverHeaders);
  if (!server.ok) {
    const code = (await server.json().catch(() => null))?.code;
    if (code === "PGRST205" || code === "42P01") {
      throw new Error("The study schema was not found. Apply the migration in this project and verify that the Data API exposes the public schema.");
    }
    throw new Error("The server could not query the study schema (HTTP " + server.status + "). Check the server key and Data API settings.");
  }
  console.log("The server key can query the study schema.");

  const browser = await request(profiles, { apikey: publishableKey });
  if (![401, 403].includes(browser.status)) {
    throw new Error(browser.ok ? "The publishable key can access study_profiles. Review the database grants."
      : "Unexpected response while checking publishable-key isolation (HTTP " + browser.status + ").");
  }
  console.log("The publishable key has no direct access to study profiles.");
  if (process.env.NEXT_PUBLIC_MINDRAZE_BACKEND !== "true") {
    throw new Error("Set NEXT_PUBLIC_MINDRAZE_BACKEND=true and restart Next.js to enable the built-in study API.");
  }
}

try {
  await check();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
