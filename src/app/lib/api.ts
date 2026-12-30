import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { BACKEND, visitorHeaders } from "./backend";
import type { Me, SiteConfig } from "./types";

export class BackendError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/**
 * Read from the backend while rendering a page. Nothing is cached: a film that is
 * withdrawn has to vanish at once, and what someone may watch depends on where they are.
 */
export const maybe = cache(async <T>(path: string): Promise<T | null> => {
  let response: Response;
  try {
    response = await fetch(BACKEND + path, { headers: await visitorHeaders(), cache: "no-store", signal: AbortSignal.timeout(15000) });
  } catch {
    throw new BackendError(503, "The film library is not answering.");
  }
  if (response.status === 404) return null;
  if (!response.ok) throw new BackendError(response.status, `The film library answered ${response.status}.`);

  return response.json();
});

/** The same, for pages that cannot exist without the answer. */
export async function read<T>(path: string): Promise<T> {
  const answer = await maybe<T>(path);
  if (answer === null) notFound();
  return answer;
}

export const data = async <T>(path: string): Promise<T> => (await read<{ data: T }>(path)).data;

/** The signed-in person, or null. */
export const me = cache(async (): Promise<Me | null> => {
  const send = await visitorHeaders();
  if (!send.Authorization) return null;
  try {
    const response = await fetch(BACKEND + "me", { headers: send, cache: "no-store", signal: AbortSignal.timeout(15000) });
    return response.ok ? (await response.json()).data : null;
  } catch {
    return null;
  }
});

/** The site must still load when its settings cannot be read. */
export const config = cache(async (): Promise<SiteConfig> => {
  try {
    return await data<SiteConfig>("config");
  } catch {
    return { name: "PactCinema", description: null, email: null, social: [], country: null, currencies: {}, terms: { publisher_share: 70, cost_percent: 10, hold_days: 14, minimum_payout: {} }, pay_with: [], pages: [] };
  }
});
