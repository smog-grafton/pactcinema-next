/** Where to go after signing in. Only an address on this site counts, so a link cannot send people elsewhere. */
export function safeNext(next: unknown, fallback = "/library"): string {
  if (typeof next !== "string" || !next.startsWith("/") || /^\/[/\\]/.test(next) || /[\u0000-\u001f\\]/.test(next)) return fallback;
  return /^\/(login|register|forgot-password|reset-password)/.test(next) ? fallback : next;
}
