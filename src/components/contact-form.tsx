"use client";

import { Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { countSupportWords, supportCategories, supportEmail, supportLimits } from "@/lib/support";
import { useWorkspace } from "./workspace";

export function ContactForm() {
  const { token, user } = useWorkspace();
  const [status, setStatus] = useState<{ type: "sent" | "error"; message: string; reportId?: string; replyTo?: string }>();
  const [pending, setPending] = useState(false);
  const signedIn = Boolean(token && user?.emailVerified);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const category = String(fields.get("category") ?? "");
    const summary = String(fields.get("summary") ?? "").trim();
    const location = String(fields.get("location") ?? "").trim();
    const details = String(fields.get("details") ?? "").trim();
    const replyEmail = String(fields.get("replyEmail") ?? "").trim();
    if (!summary || !details) {
      setStatus({ type: "error", message: "Enter a summary and describe what happened." });
      return;
    }
    if (countSupportWords(details) < supportLimits.minimumWords) {
      setStatus({ type: "error", message: `Describe the issue in at least ${supportLimits.minimumWords} words.` });
      return;
    }
    setPending(true);
    setStatus(undefined);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(signedIn ? { Authorization: "Bearer " + token } : {}) },
        body: JSON.stringify({ category, summary, location, details, replyEmail }),
        signal: AbortSignal.timeout(28_000),
      });
      const data = await response.json().catch(() => null) as { sent?: boolean; error?: string; reportId?: string; replyTo?: string } | null;
      if (!response.ok || !data?.sent) throw new Error(data?.error || "Could not send the report. Try again.");
      form.reset();
      setStatus({ type: "sent", message: "Report accepted for email delivery.", reportId: data.reportId, replyTo: data.replyTo });
    } catch (error) {
      setStatus({ type: "error", message: error instanceof Error && error.name === "Error" ? error.message : "Could not send the report. Try again." });
    } finally { setPending(false); }
  }

  return <section className="panel contact-report" aria-labelledby="contact-form-title">
    <h2 id="contact-form-title">Report an issue</h2>
    <form method="post" className="form-stack" onSubmit={(event) => void submit(event)}>
      <label>Report type<select name="category">{supportCategories.map((category) => <option key={category}>{category}</option>)}</select></label>
      <label>Summary<input name="summary" maxLength={supportLimits.summary} required placeholder="A short title for the issue" /></label>
      <label>Page or feature <small>Optional</small><input name="location" maxLength={supportLimits.location} placeholder="For example, Class 9 Physics in Solutions" /></label>
      <label>What happened?<textarea name="details" rows={6} maxLength={supportLimits.details} required aria-describedby="contact-detail-help contact-privacy" />
        <small id="contact-detail-help">Use at least {supportLimits.minimumWords} words. Include what you tried and what happened.</small>
      </label>
      {signedIn ? <p className="contact-note">Support will reply to your account email, {user?.email}.</p>
        : <label>Email for a reply<input name="replyEmail" type="email" maxLength={254} autoComplete="email" required /></label>}
      <p id="contact-privacy" className="contact-note">Leave out passwords, verification codes and other students’ personal information.</p>
      <div className="actions">
        <button type="submit" className="button primary" disabled={pending}><Send size={16} aria-hidden />{pending ? "Sending…" : "Send report"}</button>
      </div>
      {status && <div className={"notice " + (status.type === "error" ? "error" : "success")} role={status.type === "error" ? "alert" : "status"}>
        {status.message}{status.type === "error" && <> You can also email <a href={"mailto:" + supportEmail}>{supportEmail}</a>.</>}
        {status.reportId && <div className="contact-reference">Report reference <code>{status.reportId}</code></div>}
        {status.replyTo && <div className="contact-reference">Reply email {status.replyTo}</div>}
      </div>}
    </form>
  </section>;
}
