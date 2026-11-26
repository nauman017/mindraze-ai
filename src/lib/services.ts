type AuthUser = { id: string; email?: string; user_metadata?: { display_name?: string }; app_metadata?: { role?: string } };
export type Identity = { id: string; name: string; email: string; admin: boolean; demo: boolean };
export type Session = { access_token: string; refresh_token: string; expires_in: number; user: AuthUser };

const authUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const nativeBackend = process.env.NEXT_PUBLIC_MINDRAZE_BACKEND === "true";
const serviceUrl = nativeBackend ? "/api" : process.env.NEXT_PUBLIC_MINDRAZE_API_URL?.replace(/\/$/, "");
export const authConfigured = Boolean(authUrl && publicKey);
export const serviceConfigured = Boolean(serviceUrl);

export async function authRequest<T>(path: string, method: string, data?: object, token?: string): Promise<T> {
  if (!authConfigured) throw new Error("Account services are unavailable. You can open the demo workspace.");
  const response = await fetch(authUrl + "/auth/v1/" + path, {
    method, headers: { apikey: publicKey!, "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
    body: data ? JSON.stringify(data) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    if (response.status === 429) throw new Error("Too many requests. Please try again shortly.");
    if (response.status >= 500) throw new Error("Account services are temporarily unavailable. Please try again.");
    if (response.status === 401 || path === "token?grant_type=password") throw new Error("Sign-in failed. Check your email and password or request a reset.");
    throw new Error("The account request could not be completed. Check your details and try again.");
  }
  return response.status === 204 ? undefined as T : await response.json() as T;
}

export function identityFrom(user: AuthUser): Identity {
  return { id: user.id, email: user.email ?? "", name: user.user_metadata?.display_name || user.email?.split("@")[0] || "Student", demo: false, admin: user.app_metadata?.role === "admin" };
}

export async function studyRequest<T>(path: string, body: object | FormData, token: string): Promise<T> {
  if (!serviceUrl || !token) throw new Error("This service is unavailable in the current workspace.");
  const form = body instanceof FormData;
  const response = await fetch(serviceUrl + "/" + path, {
    method: "POST", headers: { Authorization: "Bearer " + token, ...(!form ? { "Content-Type": "application/json" } : {}) },
    body: form ? body : JSON.stringify(body), signal: AbortSignal.timeout(60000),
  });
  if (response.status === 401) throw new Error("Your session expired. Please sign in again.");
  if (!response.ok && nativeBackend) {
    const payload = await response.json().catch(() => null) as { error?: unknown } | null;
    if (typeof payload?.error === "string") throw new Error(payload.error);
  }
  if (response.status === 403) throw new Error("Your plan does not allow this action.");
  if (response.status === 429) throw new Error("The service limit was reached. Try again later or check your plan.");
  if (!response.ok) throw new Error("The service could not complete the request. You can retry.");
  return await response.json() as T;
}
