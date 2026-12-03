import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { countSupportWords, supportCategories, supportEmail, supportLimits } from "@/lib/support";
import { ApiError, adminAuth, authenticate, body, validText } from "@/lib/server/database";

const headers = { "Cache-Control": "private, no-store" };
const submissionWindowMs = 30 * 60 * 1000;
const mailUnavailable = "Online reporting is temporarily unavailable. Your report is still here.";
const emailAddress = /^[^\s@<>;,]+@[^\s@<>;,]+\.[^\s@<>;,]+$/;

type AdminDirectoryUser = {
  email?: string;
  email_confirmed_at?: string;
  is_anonymous?: boolean;
  app_metadata?: { role?: string };
};

async function adminRecipients() {
  const recipients = new Set<string>();
  const perPage = 1000;
  for (let page = 1; page <= 5; page++) {
    const { users } = await adminAuth<{ users: AdminDirectoryUser[] }>(`users?page=${page}&per_page=${perPage}`);
    for (const user of users) {
      if (user.app_metadata?.role !== "admin" || !user.email_confirmed_at || user.is_anonymous) continue;
      const email = user.email?.trim().toLowerCase();
      if (email && email !== supportEmail) recipients.add(email);
    }
    if (users.length < perPage) return [...recipients].sort();
  }
  throw new ApiError(503, "The admin recipient list could not be completed. Your report is still here.");
}

function validRecipients(addresses: string[]) {
  return addresses.length < 100 && addresses.every((address) => emailAddress.test(address));
}

export async function GET(request: Request) {
  try {
    await authenticate(request, true);
    const addresses = await adminRecipients();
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
    if (countSupportWords(details) < supportLimits.minimumWords) {
      throw new ApiError(400, `Describe the issue in at least ${supportLimits.minimumWords} words.`);
    }
    const replyTo = account ? account.email : validText(input.replyEmail, 254, "reply email", true);
    if (!replyTo || !emailAddress.test(replyTo)) throw new ApiError(400, "Enter a valid email address for replies.");
    const adminAddresses = await adminRecipients();
    if (!validRecipients(adminAddresses)) throw new ApiError(503, mailUnavailable);
    // Resend deduplicates retries and limits each verified account or guest network to one report per window.
    const sender = account ? "account:" + account.student : "guest:" + (ip ?? "local");
    const senderHash = createHmac("sha256", key).update(sender).digest("hex");
    const window = Math.floor(Date.now() / submissionWindowMs);
    const recipients = [supportEmail, ...adminAddresses];
    const text = [
      "Summary: " + summary,
      "Reporter email: " + replyTo,
      ...(location ? ["Page or feature: " + location] : []),
      "",
      details,
    ].join("\n");
    let response: Response;
    try {
      response = await fetch("https://api.resend.com/emails/batch", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
          "Idempotency-Key": `mindraze-support/${senderHash}/${window}`,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
        body: JSON.stringify(recipients.map((recipient) => ({
          from: "MindRaze Support <noreply@velloxtech.com>",
          to: [recipient],
          subject: `MindRaze support report: ${category}`,
          text,
          reply_to: replyTo,
        }))),
      });
    } catch { throw new ApiError(503, mailUnavailable); }
    const result = await response.json().catch(() => null) as { data?: { id?: string }[]; name?: string } | null;
    if (response.status === 409 && result?.name === "invalid_idempotent_request") {
      throw new ApiError(429, "You sent a different report recently. Try again later.");
    }
    if (response.status === 409 && result?.name === "concurrent_idempotent_requests") {
      throw new ApiError(503, "Your report is already being sent. Wait a moment and try again.");
    }
    const deliveries = result?.data;
    const reportId = deliveries?.[0]?.id;
    if (!response.ok || !reportId || !deliveries || deliveries.length !== recipients.length || deliveries.some((item) => !item?.id)) {
      console.warn("Contact email rejected by provider", { status: response.status, code: /^(?:[a-z_]{1,64})$/.test(result?.name ?? "") ? result?.name : undefined });
      throw new ApiError(503, mailUnavailable);
    }
    console.info("Contact report accepted", { reportId, deliveryIds: deliveries.map(({ id }) => id) });
    return Response.json({ sent: true, reportId, replyTo }, { headers });
  } catch (error) {
    if (error instanceof ApiError) return Response.json({ error: error.message }, { status: error.status, headers });
    return Response.json({ error: mailUnavailable }, { status: 503, headers });
  }
}
