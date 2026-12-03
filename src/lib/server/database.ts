import { hasMfaClaim } from "@/lib/auth-assurance";

﻿export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

const url = () => process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");

async function upstream(path: string, headers: Record<string, string>, init: RequestInit = {}) {
  try {
    return await fetch(url() + path, { ...init, cache: "no-store", headers: { ...headers, ...init.headers }, signal: AbortSignal.timeout(15000) });
  } catch { throw new ApiError(503, "The study database is temporarily unavailable."); }
}

export async function authenticate(request: Request, admin = false) {
  const auth = request.headers.get("authorization");
  if (!auth || !/^Bearer [\w.-]+$/i.test(auth)) throw new ApiError(401, "Sign in to use this service.");
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url() || !key || !process.env.SUPABASE_SECRET_KEY) throw new ApiError(503, "Study services need a Supabase configuration.");
  const response = await upstream("/auth/v1/user", { apikey: key, Authorization: auth });
  if (response.status === 401 || response.status === 403) throw new ApiError(401, "Your session has expired. Sign in again.");
  if (!response.ok) throw new ApiError(503, "The sign-in service is temporarily unavailable.");
  const student = await response.json() as { id?: string; email?: string; email_confirmed_at?: string; is_anonymous?: boolean; app_metadata?: { role?: string }; factors?: { status: string }[] };
  if (!student.id || !uuidPattern.test(student.id)) throw new ApiError(401, "Sign in to use this service.");
  if (student.is_anonymous || !student.email_confirmed_at) {
    throw new ApiError(403, "Confirm your email and sign in to use study services.");
  }
  if (admin && student.app_metadata?.role !== "admin") {
    throw new ApiError(403, "Verified administrator access is required.");
  }
  // Auth has verified this exact bearer token and returned the current account.
  const verifiedStaff = student.app_metadata?.role === "admin" &&
    hasMfaClaim(auth.slice(7), student.id) &&
    !!student.factors?.some((factor) => factor.status === "verified");
  if (admin && !verifiedStaff) {
    throw new ApiError(403, "Verify your authenticator before opening administration.");
  }
  return { student: student.id, email: student.email, verifiedStaff };
}

export async function adminAuth<T>(path: string): Promise<T> {
  const key = process.env.SUPABASE_SECRET_KEY!;
  const headers: Record<string, string> = { apikey: key };
  if (!key.startsWith("sb_secret_")) headers.Authorization = "Bearer " + key;
  const response = await upstream("/auth/v1/admin/" + path, headers);
  if (response.status === 404) throw new ApiError(404, "Student account not found.");
  if (!response.ok) throw new ApiError(502, "The account directory is temporarily unavailable.");
  return response.json() as Promise<T>;
}

export const uuidPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

export async function db<T>(resource: string, options: { method?: string; query?: Record<string, string>; data?: object; prefer?: string; onMissingTable?: T } = {}) {
  const key = process.env.SUPABASE_SECRET_KEY!;
  const headers: Record<string, string> = { apikey: key, "Content-Type": "application/json" };
  // Legacy Supabase service-role keys use JWT authorization. Secret keys use the apikey header.
  if (!key.startsWith("sb_secret_")) headers.Authorization = "Bearer " + key;
  if (options.prefer) headers.Prefer = options.prefer;
  const query = new URLSearchParams(options.query);
  const response = await upstream("/rest/v1/" + resource + (query.size ? "?" + query : ""), headers, {
    method: options.method ?? "GET", body: options.data === undefined ? undefined : JSON.stringify(options.data),
  });
  if (!response.ok) {
    if (response.status === 404 && options.onMissingTable !== undefined) {
      const error = await response.json().catch(() => null) as { code?: string } | null;
      if (error?.code === "PGRST205") return options.onMissingTable;
    }
    throw new ApiError(502, "The study database could not complete this request.");
  }
  const payload = await response.text();
  return (payload ? JSON.parse(payload) : undefined) as T;
}

export function rpc<T>(name: string, data: object) { return db<T>("rpc/" + name, { method: "POST", data }); }

export async function reserveUsage(student: string, feature: "tutor" | "uploads" | "generation", verifiedStaff = false) {
  const defaults = { tutor: 30, uploads: 10, generation: 30 };
  const raw = Number(process.env["MINDRAZE_MONTHLY_" + feature.toUpperCase()]);
  const studentLimit = Number.isInteger(raw) && raw > 0 && raw <= 10000 ? raw : defaults[feature];
  const limit = verifiedStaff ? Math.max(1000, studentLimit) : studentLimit;
  if (!await rpc<boolean>("study_reserve_usage", { p_student: student, p_feature: feature, p_limit: limit })) throw new ApiError(429, "You have reached this month's usage allowance.");
}

export async function body(request: Request, max = 150000): Promise<Record<string, unknown>> {
  const reader = request.body?.getReader();
  if (!reader) throw new ApiError(400, "Provide a JSON object.");
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      length += part.value.byteLength;
      if (length > max) { await reader.cancel(); throw new ApiError(413, "This request is too large."); }
      chunks.push(part.value);
    }
    const parsed: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error();
    return parsed as Record<string, unknown>;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(400, "Provide a valid JSON object.");
  } finally { reader.releaseLock(); }
}

export function validText(value: unknown, max: number, field: string, optional = false) {
  if (value === undefined && optional) return "";
  if (typeof value !== "string" || value.length > max) throw new ApiError(400, "Invalid " + field + ".");
  const text = value.replaceAll("\u0000", "").trim();
  if (!optional && !text) throw new ApiError(400, "Invalid " + field + ".");
  return text;
}

export function validId(value: unknown, field: string) {
  if (typeof value !== "string" || !uuidPattern.test(value)) throw new ApiError(400, "Invalid " + field + ".");
  return value;
}
