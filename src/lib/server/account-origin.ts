import { ApiError } from "./database";

export function accountOrigin(request: Request, errorMessage: string) {
  const url = new URL(request.url);
  const browserOrigin = request.headers.get("origin");
  const requestHost = request.headers.get("host");
  const loopback = ["localhost", "127.0.0.1", "[::1]"];
  const local = loopback.includes(url.hostname);
  if (browserOrigin === url.origin && (!local || !requestHost || requestHost === url.host)) return url.origin;

  // Next can normalize a loopback address to localhost when building request.url.
  const browser = browserOrigin ? URL.parse(browserOrigin) : null;
  if (local && browser && browser.origin === browserOrigin &&
      loopback.includes(browser.hostname) && browser.protocol === url.protocol && browser.port === url.port &&
      requestHost === browser.host) return browser.origin;

  throw new ApiError(403, errorMessage);
}
