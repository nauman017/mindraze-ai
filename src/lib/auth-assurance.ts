export function hasMfaClaim(token: string, userId: string) {
  const parts = token.split(".");
  if (parts.length !== 3 || !parts.every(Boolean)) return false;
  try {
    const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/"))) as { sub?: string; aal?: string };
    return payload.sub === userId && payload.aal === "aal2";
  } catch {
    return false;
  }
}
