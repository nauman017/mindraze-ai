"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { authConfigured, authRequest, demoEnabled, UnusableEmailLinkError, type Session } from "@/lib/services";
import { useWorkspace } from "./workspace";
import { grades, type Grade } from "@/lib/study";
import { signInDestination } from "@/lib/workspace-navigation";

type Mode = "login" | "register" | "recover" | "reset" | "resend";
const details = {
  login: ["Sign in", "Open your MindRaze AI workspace."],
  register: ["Create your account", "Get started with Class 9 and Class 10 courses."],
  recover: ["Reset your password", "Enter your account email to receive a reset link."],
  reset: ["Choose a new password", "Use at least 8 characters."],
  resend: ["Resend confirmation", "Enter the email address you used to register."],
};

async function requestAccountEmail(action: "resend" | "recover", email: string) {
  let response: Response;
  try {
    response = await fetch("/api/auth/email/" + action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
      signal: AbortSignal.timeout(22_000),
    });
  } catch { throw new Error("Could not reach MindRaze. Check your connection and try again."); }
  const result = await response.json().catch(() => null) as { accepted?: boolean; error?: string } | null;
  if (!response.ok || !result?.accepted) throw new Error(result?.error || "Account email is temporarily unavailable.");
  return action === "resend"
    ? "If your account still needs confirmation, check your inbox and spam folder for the latest link."
    : "If this email has an account, check your inbox and spam folder for the reset link.";
}

export function AuthForm({ mode }: { mode: Mode }) {
  const { openDemo, acceptSession, sessionNotice } = useWorkspace();
  const query = useSearchParams();
  const router = useRouter();
  const [state, setState] = useState({ busy: false, error: "", success: "" });
  const [grade, setGrade] = useState<Grade>("Class 9");
  const resetAccess = useRef("");
  const signupConfirmation = mode === "login" && query.get("verify") === "signup";
  const signupHash = signupConfirmation ? query.get("token_hash") : null;
  const recoveryHash = mode === "reset" ? query.get("token_hash") : null;
  const [confirmed, setConfirmed] = useState(false);
  const [unusableHash, setUnusableHash] = useState<string | null>(null);
  const [passwordUpdated, setPasswordUpdated] = useState(false);
  const [pendingEmail, setPendingEmail] = useState("");
  const next = signInDestination(query.get("next"));
  const adminLogin = mode === "login" && /^\/admin\/?$/.test(next.split("?", 1)[0]);
  const emailOnly = mode === "recover" || mode === "resend";

  useEffect(() => {
    if (mode !== "login") return;
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    if (fragment.has("access_token") && ["signup", "email"].includes(fragment.get("type") ?? "")) {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }, [mode]);

  async function confirmSignup() {
    if (!signupHash || state.busy) return;
    setState({ busy: true, error: "", success: "" });
    try {
      const session = await authRequest<Partial<Session>>("verify", "POST", { token_hash: signupHash, type: "email" });
      if (!session.access_token || !session.user) throw new Error("Email confirmation could not be completed.");
      await authRequest("logout?scope=local", "POST", undefined, session.access_token).catch(() => undefined);
      setConfirmed(true);
      history.replaceState(null, "", "/login");
      setState({ busy: false, error: "", success: "Your email is confirmed. You can now sign in." });
    } catch (error) {
      if (error instanceof UnusableEmailLinkError) {
        setUnusableHash(signupHash);
        history.replaceState(null, "", "/login?verify=signup");
      }
      setState({ busy: false, error: error instanceof Error ? error.message : "This confirmation link could not be verified.", success: "" });
    }
  }

  async function resendConfirmation() {
    if (!pendingEmail || state.busy) return;
    setState({ busy: true, error: "", success: "" });
    try {
      const success = await requestAccountEmail("resend", pendingEmail);
      setState({ busy: false, error: "", success });
    } catch (error) {
      setState({ busy: false, error: error instanceof Error ? error.message : "Could not resend your confirmation.", success: "" });
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state.busy || passwordUpdated) return;
    const values = new FormData(event.currentTarget);
    const email = String(values.get("email") ?? "").trim();
    const password = String(values.get("password") ?? "");
    if ((mode === "register" || mode === "reset") && password !== values.get("confirmPassword")) {
      setState({ busy: false, error: "The passwords do not match.", success: "" });
      return;
    }
    setState({ busy: true, error: "", success: "" });
    try {
      if (mode === "recover" || mode === "resend") {
        const success = await requestAccountEmail(mode, email);
        setState({ busy: false, error: "", success });
      } else if (mode === "reset") {
        const hash = new URLSearchParams(window.location.hash.slice(1));
        const legacyAccess = hash.get("type") === "recovery" ? hash.get("access_token") : null;
        if (!resetAccess.current && recoveryHash) {
          const verified = await authRequest<Partial<Session>>("verify", "POST", { token_hash: recoveryHash, type: "recovery" });
          if (!verified.access_token) throw new Error("This reset link has expired. Request a new link.");
          resetAccess.current = verified.access_token;
          history.replaceState(null, "", "/reset-password");
        }
        const access = resetAccess.current || legacyAccess;
        if (!access) throw new Error("This reset link is missing or expired. Request a new link.");
        await authRequest("user", "PUT", { password }, access);
        await authRequest("logout?scope=local", "POST", undefined, access).catch(() => undefined);
        history.replaceState(null, "", "/reset-password");
        resetAccess.current = "";
        setPasswordUpdated(true);
        setState({ busy: false, error: "", success: "Password updated. You can sign in with your new password." });
      } else if (mode === "register") {
        const name = String(values.get("name") ?? "").trim();
        if (!name) throw new Error("Enter your display name.");
        let response: Response;
        try {
          response = await fetch("/api/auth/signup", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password, name, grade }), signal: AbortSignal.timeout(22_000),
          });
        } catch { throw new Error("Could not reach MindRaze to finish signup. Check your connection and inbox, then try again."); }
        const result = await response.json().catch(() => null) as (Partial<Session> & { error?: string }) | null;
        if (!response.ok || !result) throw new Error(result?.error || "Registration is temporarily unavailable. Try again or contact support.");
        if (result.access_token && result.refresh_token && result.user) {
          acceptSession(result as Session);
          router.replace("/profile");
        } else {
          setPendingEmail(email);
          setState({ busy: false, error: "", success: "Check your inbox to confirm your email, then sign in." });
        }
      } else {
        const result = await authRequest<Session>("token?grant_type=password", "POST", { email, password });
        acceptSession(result);
        router.replace(next);
      }
    } catch (error) {
      setState({ busy: false, success: "", error: error instanceof Error ? error.message : "Something went wrong. Please try again." });
    }
  }

  const confirmEmail = signupConfirmation && !confirmed;
  const needsNewLink = confirmEmail && (!signupHash || signupHash === unusableHash);
  return <div className="auth-wrapper"><section className="panel auth-card">
    <h1>{needsNewLink ? "Request a new confirmation link" : confirmEmail ? "Confirm your email" : adminLogin ? "Administrator sign in" : details[mode][0]}</h1><p>{needsNewLink ? "Use the newest link from your inbox. If you already confirmed your email, you can sign in." : confirmEmail ? "Use this link once to confirm the email address for your MindRaze AI account." : adminLogin ? "Sign in with your verified administrator account." : details[mode][1]}</p>
    {!authConfigured && <p className="notice warning">Account services are unavailable in this environment.</p>}
    {(state.error || (mode === "login" && sessionNotice)) && <p className="notice error" role="alert">{state.error || sessionNotice}</p>}
    {state.success && <p className="notice success" role="status">{state.success}</p>}
    {confirmEmail ? <div className="actions">{needsNewLink ? <Link href="/resend-confirmation" className="button primary">Resend confirmation</Link> : <button type="button" className="button primary" disabled={state.busy || !authConfigured} onClick={() => void confirmSignup()}>{state.busy ? "Confirming…" : "Confirm email"}</button>}</div> : pendingEmail ? <div className="actions">
      <button type="button" className="button secondary" disabled={state.busy} onClick={() => void resendConfirmation()}>{state.busy ? "Sending…" : "Resend confirmation"}</button>
      <button type="button" className="text-link" disabled={state.busy} onClick={() => {
        setPendingEmail(""); setState({ busy: false, error: "", success: "" });
      }}>Use a different email</button>
    </div> : !passwordUpdated && <form className="form-stack" onSubmit={submit}>
      {mode === "register" && <label>Display name<input name="name" autoComplete="name" maxLength={60} required /></label>}
      {mode === "register" && <label>Class<select value={grade} onChange={(event) => setGrade(event.target.value as Grade)}>{grades.map((item) => <option key={item}>{item}</option>)}</select></label>}
      {mode !== "reset" && <label>Email address<input type="email" name="email" autoComplete="email" maxLength={254} required /></label>}
      {!emailOnly && <label>Password<input type="password" name="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={mode === "login" ? undefined : 8} required /></label>}
      {(mode === "register" || mode === "reset") && <label>Confirm password<input type="password" name="confirmPassword" autoComplete="new-password" minLength={8} required /></label>}
      <button type="submit" className="button primary" disabled={state.busy || !authConfigured}>{state.busy ? "Please wait…" : mode === "recover" ? "Send reset link" : mode === "reset" ? "Update password" : details[mode][0]}</button>
    </form>}
    <nav className="auth-links" aria-label="Account help">{confirmEmail ? <Link href="/login" onClick={() => setState({ busy: false, error: "", success: "" })}>Sign in</Link> : mode === "login" ? <><Link href="/recover">Forgot password?</Link><Link href="/register">Sign up</Link></> : <>
      <Link href="/login">Sign in</Link>{mode === "reset" && !passwordUpdated && <Link href="/recover">New reset link</Link>}
    </>}{((mode === "login" && !needsNewLink) || (mode === "register" && !pendingEmail)) && <Link href="/resend-confirmation">Resend confirmation</Link>}<Link href="/contact">Support</Link></nav>
    {demoEnabled && !confirmEmail && !adminLogin && (mode === "login" || mode === "register") && <button className="button secondary demo-button" onClick={() => { openDemo(); router.replace(next); }}>Continue in demo mode</button>}
  </section></div>;
}
