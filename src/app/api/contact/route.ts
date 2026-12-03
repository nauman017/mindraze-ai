import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { supportCategories, supportEmail, supportLimits, supportReportText } from "@/lib/support";
import { ApiError, authenticate, body, validText } from "@/lib/server/database";

const headers = { "Cache-Control": "private, no-store" };
const submissionWindowMs = 30 * 60 * 1000;
const mailUnavailable = "Online reporting is temporarily unavailable. Your report is still here.";
const emailAddress = /^[^\s@<>;,]+@[^\s@<>;,]+\.[^\s@<>;,]+$/;

function adminRecipients() {
  return [...new Set((process.env.MINDRAZE_SUPPORT_ADMIN_EMAILS ?? "").split(",")
    .map((address) => address.trim().toLowerCase()).filter(Boolean))].filter((address) => address !== supportEmail);
}

function validRecipients(addresses: string[]) {
  return addresses.length <= 10 && addresses.every((address) => emailAddress.test(address));
}

export async function GET(request: Request) {
  try {
    await authenticate(request, true);
    const addresses = adminRecipients();
    return Response.json({
      sendingKeyConfigured: Boolean(process.env.MINDRAZE_SUPPORT_RESEND_KEY?.trim()),
      adminCopies: addresses.length,
      adminCopiesValid: validRecipients(addresses),
    }, { headers });
  } catch (error) {
    if (error instanceof ApiError) return Response.json({ error: error.message }, { status: error.status, headers });
    return Response.json({ error: "Could not check report delivery settings." }, { status: 503, headers });
  }
}

export async function POST(request: Request) {
  try {
    const key = process.env.MINDRAZE_SUPPORT_RESEND_KEY?.trim();
    if (!key) throw new ApiError(503, mailUnavailable);
    const signedIn = request.headers.has("authorization");
    const account = signedIn ? await authenticate(request) : undefined;
    const ip = process.env.VERCEL === "1" ? request.headers.get("x-vercel-forwarded-for")?.trim() : undefined;
    if (!account && process.env.NODE_ENV !== "development" && (!ip || !isIP(ip))) {
      throw new ApiError(403, "Sign in to send this report from your account.");
    }
    const input = await body(request, 10_000);
    const category = supportCategories.find((option) => option === input.category);
    if (!category) throw new ApiError(400, "Choose a report type.");
    const summary = validText(input.summary, supportLimits.summary, "summary").replace(/\s+/g, " ");
    const location = validText(input.location, supportLimits.location, "page or feature", true);
    const details = validText(input.details, supportLimits.details, "report details");
    const replyTo = account?.email || validText(input.replyEmail, 254, "reply email", true);
    if (replyTo && !emailAddress.test(replyTo)) throw new ApiError(400, "Enter a valid email address for replies.");
    const adminAddresses = adminRecipients();
    if (!validRecipients(adminAddresses)) throw new ApiError(503, mailUnavailable);
    // Resend deduplicates retries and limits each verified account or guest network to one report per window.
    const sender = account ? "account:" + account.student : "guest:" + (ip ?? "local");
    const senderHash = createHmac("sha256", key).update(sender).digest("hex");
    const window = Math.floor(Date.now() / submissionWindowMs);
    let response: Response;
    try {
      response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
          "Idempotency-Key": `mindraze-support/${senderHash}/${window}`,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
        body: JSON.stringify({
          from: "MindRaze Support <noreply@velloxtech.com>",
          to: [supportEmail],
          ...(adminAddresses.length ? { bcc: adminAddresses } : {}),
          subject: `[MindRaze] ${category}: ${summary}`,
          text: supportReportText(location, details),
          ...(replyTo ? { reply_to: replyTo } : {}),
        }),
      });
    } catch { throw new ApiError(503, mailUnavailable); }
    const result = await response.json().catch(() => null) as { id?: string; name?: string } | null;
    if (response.status === 409 && result?.name === "invalid_idempotent_request") {
      throw new ApiError(429, "You sent a different report recently. Try again later.");
    }
    if (response.status === 409 && result?.name === "concurrent_idempotent_requests") {
      throw new ApiError(503, "Your report is already being sent. Wait a moment and try again.");
    }
    if (!response.ok || !result?.id) {
      console.warn("Contact email rejected by provider", { status: response.status, code: /^(?:[a-z_]{1,64})$/.test(result?.name ?? "") ? result?.name : undefined });
      throw new ApiError(503, mailUnavailable);
    }
    return Response.json({ sent: true, reportId: result.id }, { headers });
  } catch (error) {
    if (error instanceof ApiError) return Response.json({ error: error.message }, { status: error.status, headers });
    return Response.json({ error: mailUnavailable }, { status: 503, headers });
  }
}
