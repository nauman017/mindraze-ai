import { ApiError, body, validText } from "@/lib/server/database";
import { accountOrigin } from "@/lib/server/account-origin";

export async function POST(request: Request, context: RouteContext<"/api/auth/email/[action]">) {
  const requestId = crypto.randomUUID();
  const headers = { "Cache-Control": "private, no-store", "X-Request-Id": requestId };
  const { action } = await context.params;
  if (action !== "resend" && action !== "recover") {
    return Response.json({ error: "Account email action not found." }, { status: 404, headers });
  }
  try {
    const origin = accountOrigin(request, "Open the MindRaze account page to request an email.");
    const input = await body(request, 2_000);
    const email = validText(input.email, 254, "email address");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email)) throw new ApiError(400, "Enter a valid email address.");

    const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!projectUrl || !key) throw new ApiError(503, "Account email is temporarily unavailable.");
    const endpoint = new URL("/auth/v1/" + action, projectUrl);
    endpoint.searchParams.set("redirect_to", origin + (action === "resend" ? "/login" : "/reset-password"));
    const result = await fetch(endpoint, {
      method: "POST",
      cache: "no-store",
      redirect: "error",
      headers: { apikey: key, "Content-Type": "application/json" },
      body: JSON.stringify(action === "resend" ? { email, type: "signup" } : { email }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!result.ok) {
      const data = await result.json().catch(() => null);
      const code = data?.error_code ?? data?.code;
      if (result.status === 429 || code === "over_email_send_rate_limit" || code === "over_request_rate_limit") {
        throw new ApiError(429, "Too many email requests. Check your inbox and spam folder, then wait a few minutes before trying again.");
      }
      if (["user_not_found", "email_already_confirmed"].includes(code)) return Response.json({ accepted: true }, { headers });
      throw new ApiError(503, "The account email service could not accept the request. Try again later or contact support.");
    }
    return Response.json({ accepted: true }, { headers });
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 503;
    if (status >= 500 || status === 429) console.warn(JSON.stringify({ event: "auth_email_failure", action, status, requestId }));
    return Response.json({
      error: error instanceof ApiError ? error.message : "MindRaze could not reach the account email service. Try again later.",
    }, { status, headers });
  }
}
