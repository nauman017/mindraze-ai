"use client";

import { Mail, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { supportCategories, supportEmail, supportLimits, supportReportText } from "@/lib/support";
import { useWorkspace } from "./workspace";

export function ContactForm({ deliveryEnabled }: { deliveryEnabled: boolean }) {
  const { token, user } = useWorkspace();
  const [status, setStatus] = useState<{ type: "sent" | "draft" | "error"; message: string }>();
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
    if (!deliveryEnabled || (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "draft") {
      const subject = encodeURIComponent(`[MindRaze] ${category}: ${summary}`);
      const text = encodeURIComponent(supportReportText(location, details).replace(/\r?\n/g, "\r\n"));
      window.location.href = `mailto:${supportEmail}?subject=${subject}&body=${text}`;
      setStatus({ type: "draft", message: "Send the draft from your email app. Your report is still here if the app doesn’t open." });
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
      const data = await response.json() as { sent?: boolean; error?: string };
      if (!response.ok || !data.sent) throw new Error(data.error || "Could not send the report. Try again or open your email app.");
      form.reset();
      setStatus({ type: "sent", message: "Report sent to MindRaze support." });
    } catch (error) {
      setStatus({ type: "error", message: error instanceof Error && error.name === "Error" ? error.message : "Could not send the report. Try again or open your email app." });
    } finally { setPending(false); }
  }

  return <section className="panel contact-report" aria-labelledby="contact-form-title">
    <h2 id="contact-form-title">Report an issue</h2>
    <form method="post" className="form-stack" onSubmit={(event) => void submit(event)}>
      <label>Report type<select name="category">{supportCategories.map((category) => <option key={category}>{category}</option>)}</select></label>
      <label>Summary<input name="summary" maxLength={supportLimits.summary} required placeholder="A short title for the issue" /></label>
      <label>Page or feature <small>Optional</small><input name="location" maxLength={supportLimits.location} placeholder="For example, Class 9 Physics in Solutions" /></label>
      <label>What happened?<textarea name="details" rows={6} maxLength={supportLimits.details} required aria-describedby="contact-privacy" /></label>
      {deliveryEnabled && !signedIn && <label>Email for a reply <small>Optional</small><input name="replyEmail" type="email" maxLength={254} autoComplete="email" /></label>}
      <p id="contact-privacy" className="contact-note">Leave out passwords, verification codes and other students’ personal information.</p>
      <div className="actions">
        {deliveryEnabled && <button type="submit" className="button primary" disabled={pending}><Send size={16} aria-hidden />{pending ? "Sending…" : "Send report"}</button>}
        <button type="submit" value="draft" className={"button " + (deliveryEnabled ? "secondary" : "primary")} disabled={pending}><Mail size={16} aria-hidden />Open email draft</button>
      </div>
      {status && <p className={"notice " + (status.type === "error" ? "error" : status.type === "sent" ? "success" : "")} role={status.type === "error" ? "alert" : "status"}>{status.message}</p>}
    </form>
  </section>;
}
