const DUMMY_ORIGIN = "http://local.invalid";

/**
 * Returns `value` only if it is a same-site relative path (e.g. "/pe/123?x=1").
 * Anything else — absolute URLs, protocol-relative "//evil.com", backslash
 * tricks, control characters — falls back to `fallback`. Prevents open
 * redirects through the `next` parameter of the sign-in flow.
 */
export function safeRedirectPath(value: string | null | undefined, fallback = "/"): string {
  if (!value || value.length > 512) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return fallback;

  try {
    const url = new URL(value, DUMMY_ORIGIN);
    if (url.origin !== DUMMY_ORIGIN) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
