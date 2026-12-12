const KEY = "snimidom-auth-redirect";
export const DEFAULT_AFTER_SIGN_IN = "/owner";

/** Only same-site paths are allowed as post-sign-in destinations. */
export function safeRedirect(raw: unknown): string {
  if (typeof raw !== "string") return DEFAULT_AFTER_SIGN_IN;
  let path = raw;
  try {
    // The auth gate passes a full href; keep only the path part of same-origin URLs.
    if (/^https?:\/\//i.test(raw)) {
      const url = new URL(raw);
      if (typeof window === "undefined" || url.origin !== window.location.origin) return DEFAULT_AFTER_SIGN_IN;
      path = url.pathname + url.search + url.hash;
    }
  } catch {
    return DEFAULT_AFTER_SIGN_IN;
  }
  if (!path.startsWith("/") || path.startsWith("//") || path.startsWith("/\\") || path.startsWith("/auth")) {
    return DEFAULT_AFTER_SIGN_IN;
  }
  return path;
}

export function rememberRedirect(path: string) {
  try {
    sessionStorage.setItem(KEY, path);
  } catch {
    /* storage unavailable */
  }
}

export function takeRememberedRedirect(): string | null {
  try {
    const v = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return v;
  } catch {
    return null;
  }
}
