import "server-only";
import { cookies, headers } from "next/headers";

/** Talking to the Laravel backend. Only this server does it, so its address and keys never reach a browser. */

export const TOKEN_COOKIE = "pact_session";
export const COUNTRY_COOKIE = "pact_country";
export const BACKEND = (process.env.BACKEND_URL ?? "http://127.0.0.1:8000").replace(/\/$/, "") + "/api/pact/v1/";
export const canSwitchCountry = process.env.ALLOW_COUNTRY_SWITCH === "true";

export async function visitorHeaders(): Promise<Record<string, string>> {
  const given = await headers();
  const jar = await cookies();
  const send: Record<string, string> = { Accept: "application/json", "X-Pact-Proxy-Key": process.env.PACT_PROXY_KEY ?? "" };

  // Only a header set by our own CDN counts. Anything else could be typed in by the visitor.
  const country =
    (canSwitchCountry && jar.get(COUNTRY_COOKIE)?.value) || (process.env.COUNTRY_HEADER && given.get(process.env.COUNTRY_HEADER)) || "";
  if (/^[A-Za-z]{2}$/.test(country)) send["X-Pact-Country"] = country.toUpperCase();

  const address = process.env.CLIENT_IP_HEADER ? given.get(process.env.CLIENT_IP_HEADER) : given.get("x-forwarded-for")?.split(",").pop();
  if (address) send["X-Pact-Client-Ip"] = address.trim().replace(/^::ffff:/, "");

  const token = jar.get(TOKEN_COOKIE)?.value;
  if (token) send.Authorization = `Bearer ${token}`;

  return send;
}

/** Stops other websites from acting with a visitor's cookie. */
export function fromOurPages(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  return request.headers.get("sec-fetch-site") === "same-origin";
}
