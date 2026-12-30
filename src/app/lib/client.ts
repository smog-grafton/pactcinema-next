"use client";

/** Calls from the browser. They go through this site's own server, which adds the sign-in. */

export class CallError extends Error {
  constructor(
    message: string,
    public status: number,
    public errors: Record<string, string[]> = {},
    public body: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

type Options = { method?: string; body?: unknown; signal?: AbortSignal; headers?: Record<string, string> };

const said: Record<number, string> = {
  401: "You have been signed out. Sign in and try again.",
  403: "Your account cannot do that.",
  404: "We could not find that.",
  413: "That file is too large.",
  419: "This page is out of date. Reload it and try again.",
  429: "That was a lot of tries. Wait a minute, then try again.",
};

export async function call<T = unknown>(path: string, { method = "GET", body, signal, headers = {} }: Options = {}): Promise<T> {
  const raw = body instanceof FormData || body instanceof Blob;
  let response: Response;
  try {
    response = await fetch(path.startsWith("/") ? path : `/api/backend/${path}`, {
      method,
      signal,
      headers: { Accept: "application/json", ...(body !== undefined && !raw ? { "Content-Type": "application/json" } : {}), ...headers },
      body: body === undefined ? undefined : raw ? (body as BodyInit) : JSON.stringify(body),
      cache: "no-store",
    });
  } catch (error) {
    if ((error as Error).name === "AbortError") throw error;
    throw new CallError("We could not reach PactCinema. Check your connection and try again.", 0);
  }
  if (response.status === 204) return undefined as T;

  const answer = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = response.status < 500 && answer.message && response.status !== 401 && response.status !== 429 ? answer.message : said[response.status];
    throw new CallError(message ?? "Something went wrong on our side. Try again in a moment.", response.status, answer.errors ?? {}, answer);
  }
  return answer as T;
}

/** The first message for each field, ready to show next to it. */
export function fieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof CallError)) return {};
  return Object.fromEntries(Object.entries(error.errors).map(([field, messages]) => [field, messages[0]]));
}

export const message = (error: unknown) => (error instanceof CallError ? error.message : "Something went wrong. Try again in a moment.");
