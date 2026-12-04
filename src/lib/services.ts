import { initialCourses, type CourseStartingPoint } from "./study";
import { courseStartingPoint } from "./personalization";
import { noteUploadTooLarge } from "./notes";

export type AuthUser = { id: string; email?: string; email_confirmed_at?: string; user_metadata?: { display_name?: string; grade?: string; [key: string]: unknown }; app_metadata?: { role?: string }; factors?: { id: string; factor_type: string; status: string }[] };
export type Identity = { id: string; name: string; email: string; admin: boolean; demo: boolean; emailVerified?: boolean; grade?: "Class 9" | "Class 10"; courseStartingPoints?: Record<string, CourseStartingPoint> };
export type Session = { access_token: string; refresh_token: string; expires_in: number; user: AuthUser };

export class UnusableEmailLinkError extends Error {
  constructor() {
    super("This link is invalid, expired, or already used. Request a new link if you still need one.");
  }
}

const authUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const nativeBackend = process.env.NEXT_PUBLIC_MINDRAZE_BACKEND === "true";
export const demoEnabled = process.env.NODE_ENV === "development";
const serviceUrl = nativeBackend ? "/api" : process.env.NEXT_PUBLIC_MINDRAZE_API_URL?.replace(/\/$/, "");
export const authConfigured = Boolean(authUrl && publicKey);
export const serviceConfigured = Boolean(serviceUrl);

export async function authRequest<T>(path: string, method: string, data?: object, token?: string): Promise<T> {
  if (!authConfigured) throw new Error("Account services are unavailable.");
  const response = await fetch(authUrl + "/auth/v1/" + path, {
    method, cache: "no-store", headers: { apikey: publicKey!, "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
    body: data ? JSON.stringify(data) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    if (response.status === 429) throw new Error("Too many requests. Please try again shortly.");
    if (response.status >= 500) throw new Error("Account services are temporarily unavailable. Please try again.");
    if (path === "verify") {
      const error = await response.json().catch(() => null) as { code?: string; error_code?: string } | null;
      if ((error?.error_code ?? error?.code) === "otp_expired") throw new UnusableEmailLinkError();
      throw new Error("The email link could not be checked. Try again or request a new link.");
    }
    if (path === "token?grant_type=password") {
      const error = await response.json().catch(() => null) as { code?: string; error_code?: string } | null;
      if ((error?.error_code ?? error?.code) === "email_not_confirmed") throw new Error("Confirm your email using the link in your inbox before signing in.");
    }
    if (response.status === 401 || path === "token?grant_type=password") throw new Error("Sign-in failed. Check your email and password or request a reset.");
    throw new Error("The account request could not be completed. Check your details and try again.");
  }
  return response.status === 204 ? undefined as T : await response.json() as T;
}

const coursePreferenceKey = (courseId: string) => "mindraze_course_" + courseId;

export async function syncCourseStartingPoint(courseId: string, point: CourseStartingPoint, token: string) {
  await authRequest<AuthUser>("user", "PUT", { data: { [coursePreferenceKey(courseId)]: point } }, token);
}

export function identityFrom(user: AuthUser): Identity {
  const courseStartingPoints: Record<string, CourseStartingPoint> = {};
  for (const course of initialCourses) {
    const point = courseStartingPoint(user.user_metadata?.[coursePreferenceKey(course.id)]);
    if (point) courseStartingPoints[course.id] = point;
  }
  return { id: user.id, courseStartingPoints, email: user.email ?? "", name: user.user_metadata?.display_name || user.email?.split("@")[0] || "Student", demo: false, admin: user.app_metadata?.role === "admin", emailVerified: !!user.email_confirmed_at, grade: user.user_metadata?.grade === "Class 10" ? "Class 10" : "Class 9" };
}

async function studyResponse(path: string, body: object | FormData, token: string, accept?: string) {
  if (!serviceUrl || !token) throw new Error("This service is unavailable in the current workspace.");
  const form = body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(serviceUrl + "/" + path, {
      method: "POST", headers: { Authorization: "Bearer " + token, ...(!form ? { "Content-Type": "application/json" } : {}), ...(accept ? { Accept: accept } : {}) },
      body: form ? body : JSON.stringify(body), signal: AbortSignal.timeout((path === "notes/generate" || path === "practice/generate-topic" || path === "practice/submit") ? 270000 : path === "notes/extract" || path === "notes/retry" ? 145000 : 150000),
    });
  } catch (error) {
    if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) throw new Error("The request took too long. Please retry; the AI provider may be busy.");
    throw new Error("Could not reach the study service. Check your connection and try again.");
  }
  if (response.status === 401) throw new Error("Your session expired. Please sign in again.");
  if (!response.ok && nativeBackend) {
    const payload = await response.json().catch(() => null) as { error?: unknown } | null;
    if (typeof payload?.error === "string") throw new Error(payload.error);
  }
  if (response.status === 403) throw new Error("Your plan does not allow this action.");
  if (response.status === 413 && path === "notes/extract") throw new Error(noteUploadTooLarge);
  if (response.status === 429) throw new Error("The service limit was reached. Try again later or check your plan.");
  if (!response.ok) throw new Error("The service could not complete the request. You can retry.");
  return response;
}

export async function studyRequest<T>(path: string, body: object | FormData, token: string): Promise<T> {
  return (await studyResponse(path, body, token)).json() as Promise<T>;
}

export async function studyFile(path: "notes/image", body: object, token: string) {
  return (await studyResponse(path, body, token, "application/octet-stream")).blob();
}
