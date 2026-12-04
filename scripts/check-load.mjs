import { performance } from "node:perf_hooks";
import { parseArgs } from "node:util";

function positiveInteger(value, name, maximum) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1 || number > maximum) {
    throw new Error(`--${name} must be a whole number between 1 and ${maximum}.`);
  }
  return number;
}

function percentile(samples, percent) {
  const sorted = [...samples].sort((a, b) => a - b);
  return sorted.length ? Math.round(sorted[Math.ceil(sorted.length * percent) - 1]) : null;
}

async function run() {
  const { values } = parseArgs({ options: {
    origin: { type: "string", default: "http://127.0.0.1:3000" },
    users: { type: "string", default: "5" },
    rounds: { type: "string", default: "3" },
    "max-p95-ms": { type: "string" },
  } });
  const origin = new URL(values.origin);
  if (!["http:", "https:"].includes(origin.protocol) ||
      !["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname) ||
      origin.pathname !== "/" || origin.search || origin.hash || origin.username || origin.password) {
    throw new Error("Use a loopback origin for this load check.");
  }
  const users = positiveInteger(values.users, "users", 50);
  const rounds = positiveInteger(values.rounds, "rounds", 20);
  const maxP95 = values["max-p95-ms"] === undefined ? undefined
    : positiveInteger(values["max-p95-ms"], "max-p95-ms", 30000);
  const token = process.env.MINDRAZE_LOAD_STUDENT_TOKEN?.trim();
  if (token && !/^[\w.-]+$/.test(token)) throw new Error("Use a valid test student access token.");
  const routes = [
    { path: "/", expected: 200 },
    { path: "/login", expected: 200 },
    { path: "/courses", expected: 200 },
    { path: "/api/notes/list", expected: 401, method: "POST" },
    ...(token ? [
      { path: "/api/notes/list", expected: 200, method: "POST", token },
      { path: "/api/courses/progress", expected: 200, method: "POST", token },
    ] : []),
  ];
  if (users * rounds * routes.length > 1000) {
    throw new Error("Reduce users or rounds to keep the run at or below 1,000 requests.");
  }
  const stats = routes.map(() => ({ passed: [], errors: {} }));
  const started = performance.now();
  await Promise.all(Array.from({ length: users }, async (_, worker) => {
    for (let round = 0; round < rounds; round++) {
      for (let index = 0; index < routes.length; index++) {
        const slot = (index + worker + round) % routes.length;
        const { path, expected, method = "GET", token: accessToken } = routes[slot];
        const stat = stats[slot];
        const requestStarted = performance.now();
        let failure;
        try {
          const response = await fetch(new URL(path, origin), {
            method,
            ...(method === "POST" ? { headers: {
              "Content-Type": "application/json",
              ...(accessToken ? { Authorization: "Bearer " + accessToken } : {}),
            }, body: "{}" } : {}),
            redirect: "manual",
            signal: AbortSignal.timeout(10000),
          });
          await response.arrayBuffer();
          if (response.status !== expected) failure = "HTTP " + response.status;
        } catch (error) {
          failure = error?.name === "TimeoutError" ? "timeout" : "connection error";
        }
        if (failure) stat.errors[failure] = (stat.errors[failure] ?? 0) + 1;
        else stat.passed.push(performance.now() - requestStarted);
      }
    }
  }));
  const elapsedMs = Math.round(performance.now() - started);
  const summary = routes.map(({ path, expected, method = "GET" }, index) => {
    const { passed, errors } = stats[index];
    return {
      route: method + " " + path,
      expected,
      requests: users * rounds,
      passed: passed.length,
      p50Ms: percentile(passed, 0.50),
      p95Ms: percentile(passed, 0.95),
      errors,
    };
  });
  console.log(JSON.stringify({ origin: origin.origin, users, rounds, elapsedMs, summary }, null, 2));
  if (summary.some(({ passed, requests, p95Ms }) => passed !== requests ||
      (maxP95 !== undefined && p95Ms > maxP95))) process.exitCode = 1;
}

try {
  await run();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
