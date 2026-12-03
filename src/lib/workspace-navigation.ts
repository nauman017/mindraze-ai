export function signInLink(pathname: string, search = "") {
  return "/login?" + new URLSearchParams({ next: pathname + (search ? "?" + search : "") });
}

export function signInDestination(value: string | null) {
  // Only local route paths are accepted. Encoded values belong in the query string.
  const valid = value && !/[\u0000-\u001f\u007f\\]/.test(value) && /^\/(?:[\w-]+(?:\/[\w-]+)*\/?)?(?:\?.*)?$/.test(value);
  return valid ? value : "/dashboard";
}
