import Image from "next/image";
import { useEffect, useState, type FormEvent } from "react";
import { useWorkspace } from "@/components/workspace";
import { authRequest, type AuthUser, type Session } from "@/lib/services";

type Enrollment = { id: string; totp: { qr_code: string; secret: string } };
const factorIdPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function AdminMfa({ token, userId }: { token: string; userId: string }) {
  const { acceptSession, signOut } = useWorkspace();
  const [factorIds, setFactorIds] = useState<string[] | null>(null);
  const [selected, setSelected] = useState("");
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    void authRequest<AuthUser>("user", "GET", undefined, token).then((user) => {
      if (!active) return;
      const ids = (user.factors ?? []).filter((factor) => factor.factor_type === "totp" &&
        factor.status === "verified" && factorIdPattern.test(factor.id)).map((factor) => factor.id);
      setFactorIds(ids);
      setSelected(ids[0] ?? "");
    }).catch((cause) => {
      if (active) setError(cause instanceof Error ? cause.message : "Could not load your authenticators.");
    });
    return () => { active = false; };
  }, [token, retry]);

  async function enroll() {
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      const result = await authRequest<Enrollment>("factors", "POST", { factor_type: "totp", issuer: "MindRaze AI" }, token);
      if (!factorIdPattern.test(result.id) || !result.totp?.secret) throw new Error("Supabase could not create the authenticator.");
      setEnrollment(result);
    } catch {
      setError("Could not create an authenticator. Check TOTP in Supabase Auth settings or contact the project owner.");
    } finally { setBusy(false); }
  }

  async function cancelEnrollment() {
    if (!enrollment || busy) return;
    setBusy(true);
    setError("");
    try {
      await authRequest("factors/" + enrollment.id, "DELETE", undefined, token);
      setEnrollment(null);
      setCode("");
    } catch {
      setError("Could not cancel this setup. Try again, or ask the project owner to clear the pending factor.");
    } finally { setBusy(false); }
  }

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const id = enrollment?.id ?? selected;
    if (busy || !factorIdPattern.test(id) || !/^\d{6}$/.test(code)) return;
    setBusy(true);
    setError("");
    try {
      const { id: challengeId } = await authRequest<{ id: string }>("factors/" + id + "/challenge", "POST", {}, token);
      const session = await authRequest<Session>("factors/" + id + "/verify", "POST", { challenge_id: challengeId, code }, token);
      if (!session.access_token || !session.refresh_token || session.user?.id !== userId) throw new Error("Could not upgrade this session.");
      acceptSession(session);
    } catch (cause) {
      setCode("");
      setError(cause instanceof Error && cause.message.startsWith("Too many")
        ? cause.message : "Could not verify that code. Check your authenticator and try a fresh code.");
    } finally { setBusy(false); }
  }

  const showCode = Boolean(enrollment || factorIds?.length);
  return <section className="panel form-panel form-stack">
    <h1>Verify administrator sign-in</h1>
    <p>Use a six-digit code from your authenticator app to open administration.</p>
    {error && <p className="notice error" role="alert">{error}</p>}
    {factorIds === null && (error
      ? <button className="button secondary" onClick={() => { setError(""); setRetry(retry + 1); }}>Retry</button>
      : <p role="status">Checking authenticator setup…</p>)}
    {factorIds?.length === 0 && !enrollment && <div>
      <button className="button primary" onClick={() => void enroll()} disabled={busy}>{busy ? "Preparing…" : "Set up an authenticator"}</button>
    </div>}
    {enrollment && <div className="form-stack">
      <p>Scan this code in your authenticator app, or enter the setup key manually. Keep the setup key private.</p>
      {enrollment.totp.qr_code && <Image src={"data:image/svg+xml;charset=utf-8," + encodeURIComponent(enrollment.totp.qr_code)} alt="Authenticator setup QR code" width={180} height={180} unoptimized />}
      <p><code>{enrollment.totp.secret}</code></p>
      <div><button className="button secondary" onClick={() => void cancelEnrollment()} disabled={busy}>Cancel setup</button></div>
    </div>}
    {showCode && <form className="form-stack" onSubmit={verify}>
      {(factorIds?.length ?? 0) > 1 && <label>Authenticator<select value={selected} onChange={(event) => setSelected(event.target.value)}>
        {factorIds?.map((id, index) => <option key={id} value={id}>Authenticator {index + 1}</option>)}
      </select></label>}
      <label>Security code<input required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code}
        onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} /></label>
      <div><button type="submit" className="button primary" disabled={busy || code.length !== 6}>{busy ? "Verifying…" : "Verify and open admin"}</button></div>
    </form>}
    <div><button className="text-link" onClick={() => void signOut()} disabled={busy}>Sign out</button></div>
  </section>;
}
