import { createHash } from "node:crypto";
import { supportCategories, supportEmail, supportLimits, supportReportText } from "@/lib/support";
import { ApiError, authenticate, body, validText } from "@/lib/server/database";

const headers = { "Cache-Control": "private, no-store" };
const submissionWindowMs = 30 * 60 * 1000;
const mailUnavailable = "Direct delivery is unavailable. You can open your email app to send this report.";

export async function POST(request: Request) {
  try {
    const { student, email } = await authenticate(request);
    const key = process.env.MINDRAZE_SUPPORT_RESEND_KEY?.trim();
    if (!key) throw new ApiError(503, mailUnavailable);
    const input = await body(request, 10_000);
    const category = supportCategories.find((option) => option === input.category);
    if (!category) throw new ApiError(400, "Choose a report type.");
    const summary = validText(input.summary, supportLimits.summary, "summary").replace(/\s+/g, " ");
    const location = validText(input.location, supportLimits.location, "page or feature", true);
    const details = validText(input.details, supportLimits.details, "report details");
    const replyTo = email && /^[^\s@<>;,]+@[^\s@<>;,]+\.[^\s@<>;,]+$/.test(email) ? email : undefined;
    // Resend deduplicates retries and rejects a different report using the same account window.
    const account = createHash("sha256").update(student).digest("hex");
    const window = Math.floor(Date.now() / submissionWindowMs);
    let response: Response;
    try {
      response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
          "Idempotency-Key": `mindraze-support/${account}/${window}`,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
        body: JSON.stringify({
          from: "MindRaze Support <noreply@velloxtech.com>",
          to: [supportEmail],
          subject: `[MindRaze] ${category}: ${summary}`,
          text: supportReportText(location, details),
          ...(replyTo ? { reply_to: replyTo } : {}),
        }),
      });
    } catch { throw new ApiError(503, mailUnavailable); }
    const result = await response.json().catch(() => null) as { id?: string; name?: string } | null;
    if (response.status === 409 && result?.name === "invalid_idempotent_request") {
      throw new ApiError(429, "You sent a different report recently. Try again later or open your email app.");
    }
    if (response.status === 409 && result?.name === "concurrent_idempotent_requests") {
      throw new ApiError(503, "Your report is already being sent. Wait a moment and try again.");
    }
    if (!response.ok || !result?.id) throw new ApiError(503, mailUnavailable);
    return Response.json({ sent: true }, { headers });
  } catch (error) {
    if (error instanceof ApiError) return Response.json({ error: error.message }, { status: error.status, headers });
    return Response.json({ error: mailUnavailable }, { status: 503, headers });
  }
}
