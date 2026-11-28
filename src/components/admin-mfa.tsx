import Image from "next/image";
import { useEffect, useState, type FormEvent } from "react";
import { useWorkspace } from "@/components/workspace";
import { authenticatorSetup } from "@/lib/authenticator-setup";
import { authRequest, type AuthUser, type Session } from "@/lib/services";

type Enrollment = { id: string; totp?: { uri?: string; secret?: string } };
type Setup = ReturnType<typeof authenticatorSetup> & { id: string };
const factorIdPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function AdminMfa({ token, userId }: { token: string; userId: string }) {
  const { acceptSession, signOut } = useWorkspace();
  const [factorIds, setFactorIds] = useState<string[] | null>(null);
  const [selected, setSelected] = useState("");
  const [enrollment, setEnrollment] = useState<Setup | null>(null);
  const [keyNotice, setKeyNotice] = useState("");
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
      if (!factorIdPattern.test(result.id)) throw new Error("Supabase could not create the authenticator.");
      try {
        setEnrollment({ id: result.id, ...authenticatorSetup(result.totp) });
        setKeyNotice("");
      } catch (failure) {
        await authRequest("factors/" + result.id, "DELETE", undefined, token).catch(() => {});
        throw failure;
      }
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
      setKeyNotice("");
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
      <p>Open Google Authenticator and tap <strong>+</strong>. Choose <strong>Scan a QR code</strong> and point your phone at this screen.</p>
      <Image className="authenticator-qr" src={enrollment.qrImage} alt="Authenticator setup QR code" width={256} height={256} unoptimized />
      <details>
        <summary>Enter a setup key instead</summary>
        <p>In Google Authenticator, choose <strong>Enter a setup key</strong>. Use MindRaze AI as the account name and <strong>Time based</strong> as the key type.</p>
        <label>Setup key<input value={enrollment.key} readOnly autoComplete="off" spellCheck={false}
          onFocus={(event) => event.currentTarget.select()} /></label>
        <button type="button" className="button secondary" onClick={async () => {
          try { await navigator.clipboard.writeText(enrollment.key); setKeyNotice("Setup key copied. Keep it private."); }
          catch { setKeyNotice("Select the setup key above and copy it manually."); }
        }}>Copy setup key</button>
        {keyNotice && <span role="status">{keyNotice}</span>}
      </details>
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
