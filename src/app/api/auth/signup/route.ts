import { ApiError, body, validText } from "@/lib/server/database";

const headers = { "Cache-Control": "private, no-store" };

export async function POST(request: Request) {
  try {
    const origin = new URL(request.url).origin;
    if (request.headers.get("origin") !== origin) throw new ApiError(403, "Open the MindRaze registration page to create an account.");
    const input = await body(request, 8_000);
    const email = validText(input.email, 254, "email address");
    const name = validText(input.name, 60, "display name");
    const password = input.password;
    if (typeof password !== "string" || password.length < 8 || new TextEncoder().encode(password).length > 72) {
      throw new ApiError(400, "Use a password with at least 8 characters and no more than 72 bytes.");
    }
    const grade = input.grade;
    if (grade !== "Class 9" && grade !== "Class 10") throw new ApiError(400, "Choose your class.");
    const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!projectUrl || !key) throw new ApiError(503, "Registration is temporarily unavailable.");
    const endpoint = new URL("/auth/v1/signup", projectUrl);
    endpoint.searchParams.set("redirect_to", origin + "/login");
    const upstream = await fetch(endpoint, {
      method: "POST",
      cache: "no-store",
      headers: { apikey: key, "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, data: { display_name: name, grade } }),
      signal: AbortSignal.timeout(15_000),
    });
    const data = await upstream.json().catch(() => null);
    if (!upstream.ok || !data) {
      const code = data?.error_code ?? data?.code;
      if (upstream.status === 429) throw new ApiError(429, "Too many signup or email requests. Wait a few minutes and check your inbox before trying again.");
      if (code === "email_address_not_authorized" || code === "email_provider_disabled") {
        throw new ApiError(503, "Confirmation emails are unavailable for this address. Report the issue to support.");
      }
      if (code === "signup_disabled") throw new ApiError(403, "New registrations are currently closed.");
      if (code === "weak_password") throw new ApiError(400, "Choose a stronger password and try again.");
      if (upstream.status >= 500 || !data) throw new ApiError(503, "Account services could not complete signup. Check your inbox before retrying or contact support.");
      throw new ApiError(400, "Could not create your account. Check your email address and password, or try signing in if you already registered.");
    }
    const session = data.access_token && data.refresh_token && data.user
      ? { access_token: data.access_token, refresh_token: data.refresh_token, expires_in: data.expires_in, user: data.user }
      : {};
    return Response.json(session, { headers });
  } catch (error) {
    if (error instanceof ApiError) return Response.json({ error: error.message }, { status: error.status, headers });
    return Response.json({ error: "MindRaze could not reach the account service. Check your inbox before trying again or contact support." }, { status: 503, headers });
  }
}
