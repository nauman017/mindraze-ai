import { ApiError } from "./database";

export function accountOrigin(request: Request, errorMessage: string) {
  const url = new URL(request.url);
  const browserOrigin = request.headers.get("origin");
  if (browserOrigin === url.origin) return url.origin;

  // Next can normalize a loopback address to localhost when building request.url.
  const browser = browserOrigin ? URL.parse(browserOrigin) : null;
  const loopback = ["localhost", "127.0.0.1", "[::1]"];
  if (browser && browser.origin === browserOrigin && loopback.includes(url.hostname) &&
      loopback.includes(browser.hostname) && browser.protocol === url.protocol && browser.port === url.port &&
      request.headers.get("host") === browser.host) return browser.origin;

  throw new ApiError(403, errorMessage);
}
