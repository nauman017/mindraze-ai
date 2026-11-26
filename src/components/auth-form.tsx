"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { GraduationCap } from "lucide-react";
import { authConfigured, authRequest, type Session } from "@/lib/services";
import { useWorkspace } from "./workspace";

type Mode = "login" | "register" | "recover" | "reset";
const details = {
  login: ["Sign in", "Open your MindRaze AI workspace."],
  register: ["Create your account", "Get started with Mathematics and English."],
  recover: ["Reset your password", "Enter your account email to receive a reset link."],
  reset: ["Choose a new password", "Use at least 8 characters."],
};

export function AuthForm({ mode }: { mode: Mode }) {
  const { openDemo, acceptSession, sessionNotice } = useWorkspace();
  const query = useSearchParams();
  const router = useRouter();
  const [state, setState] = useState({ busy: false, error: "", success: "" });
  const path = query.get("next") ?? "";
  const next = /^\/(?![\/\\])[\w/-]*$/.test(path) ? path : "/dashboard";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const email = String(values.get("email") ?? "").trim();
    const password = String(values.get("password") ?? "");
    setState({ busy: true, error: "", success: "" });
    try {
      if (mode === "recover") {
        const redirect = encodeURIComponent(window.location.origin + "/reset-password");
        await authRequest("recover?redirect_to=" + redirect, "POST", { email });
        setState({ busy: false, error: "", success: "If this email has an account, check your inbox for the reset link." });
      } else if (mode === "reset") {
        const hash = new URLSearchParams(window.location.hash.slice(1));
        const access = hash.get("access_token");
        if (!access || hash.get("type") !== "recovery") throw new Error("This reset link is missing or expired. Request a new link.");
        await authRequest("user", "PUT", { password }, access);
        await authRequest("logout?scope=local", "POST", undefined, access).catch(() => undefined);
        history.replaceState(null, "", "/reset-password");
        setState({ busy: false, error: "", success: "Password updated. You can sign in with your new password." });
      } else if (mode === "register") {
        const name = String(values.get("name") ?? "").trim();
        if (!name) throw new Error("Enter your display name.");
        const redirect = encodeURIComponent(window.location.origin + "/login");
        const result = await authRequest<Partial<Session>>("signup?redirect_to=" + redirect, "POST", { email, password, data: { display_name: name } });
        if (result.access_token && result.refresh_token && result.user) {
          acceptSession(result as Session);
          router.replace("/profile");
        } else setState({ busy: false, error: "", success: "Check your inbox to confirm your email, then sign in." });
      } else {
        const result = await authRequest<Session>("token?grant_type=password", "POST", { email, password });
        acceptSession(result);
        router.replace(next);
      }
    } catch (error) {
      setState({ busy: false, success: "", error: error instanceof Error ? error.message : "Something went wrong. Please try again." });
    }
  }

  return <div className="auth-wrapper"><section className="panel auth-card"><span className="feature-icon"><GraduationCap size={24} /></span>
    <h1>{details[mode][0]}</h1><p>{details[mode][1]}</p>
    {!authConfigured && <p className="notice warning">Account services are unavailable in this environment. The demo uses browser-local data.</p>}
    {(state.error || (mode === "login" && sessionNotice)) && <p className="notice error" role="alert">{state.error || sessionNotice}</p>}
    {state.success && <p className="notice success" role="status">{state.success}</p>}
    <form className="form-stack" onSubmit={submit}>
      {mode === "register" && <label>Display name<input name="name" autoComplete="name" maxLength={60} required /></label>}
      {mode !== "reset" && <label>Email address<input type="email" name="email" autoComplete="email" required /></label>}
      {mode !== "recover" && <label>Password<input type="password" name="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={mode === "login" ? undefined : 8} required /></label>}
      <button type="submit" className="button primary" disabled={state.busy || !authConfigured}>{state.busy ? "Please wait…" : mode === "recover" ? "Send reset link" : mode === "reset" ? "Update password" : details[mode][0]}</button>
    </form>
    <div className="auth-links">{mode === "login" ? <><Link href="/recover">Forgot password?</Link><Link href="/register">Create an account</Link></> : <Link href="/login">Back to sign in</Link>}</div>
    {(mode === "login" || mode === "register") && <button className="button secondary demo-button" onClick={() => { openDemo(); router.replace(next); }}>Continue in demo mode</button>}
  </section></div>;
}
