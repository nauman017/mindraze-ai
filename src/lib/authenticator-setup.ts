import qrcode from "qrcode-generator";

function setupKey(value: unknown) {
  if (typeof value !== "string") return null;
  const key = value.replace(/[\s-]/g, "").replace(/=+$/, "").toUpperCase();
  return key.length >= 16 && key.length <= 128 && /^[A-Z2-7]+$/.test(key) ? key : null;
}

function totpUri(value: unknown) {
  if (typeof value !== "string") return null;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "otpauth:" && parsed.hostname === "totp" ? parsed : null;
  } catch {
    return null;
  }
}

export function authenticatorSetup(totp: { secret?: unknown; uri?: unknown } | undefined) {
  const uri = totpUri(totp?.uri);
  const uriKey = setupKey(uri?.searchParams.get("secret"));
  const manualKey = setupKey(totp?.secret);
  if (manualKey && uriKey && manualKey !== uriKey) throw new Error("Authenticator setup keys do not match.");
  const key = uriKey ?? manualKey;
  if (!key) throw new Error("Supabase returned an invalid setup key.");

  const target = uri ?? new URL("otpauth://totp/MindRaze%20AI:Administrator?issuer=MindRaze%20AI");
  target.searchParams.set("secret", key);
  const qr = qrcode(0, "M");
  qr.addData(target.toString(), "Byte");
  qr.make();
  const svg = qr.createSvgTag({ cellSize: 6, margin: 24, scalable: true });
  return { key, qrImage: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg) };
}
