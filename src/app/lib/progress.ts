"use client";

/**
 * Where somebody stopped in a film. It stays in their own browser: what people
 * watch on a human-rights site is nobody else's business, ours included.
 */
export type Stop = { slug: string; title: string; still: string | null; at: number; length: number; episode?: number | null; saved: number };

const KEY = "pact-progress";

export function stops(): Stop[] {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(kept) ? kept : [];
  } catch {
    return [];
  }
}

function keep(list: Stop[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 20)));
  } catch {
    // Private browsing can refuse this. The film still plays.
  }
}

const same = (stop: Stop, slug: string, episode?: number | null) => stop.slug === slug && (stop.episode ?? null) === (episode ?? null);

export const stopFor = (slug: string, episode?: number | null) => stops().find((stop) => same(stop, slug, episode));

export function saveStop(stop: Omit<Stop, "saved">) {
  const rest = stops().filter((other) => !same(other, stop.slug, stop.episode));
  // The first seconds and the closing credits are not worth coming back to.
  const over = stop.length > 0 && stop.at > stop.length * 0.96;
  keep(stop.at < Math.min(20, stop.length * 0.05) || over ? rest : [{ ...stop, saved: Date.now() }, ...rest]);
}

export const forget = (slug?: string) => keep(slug ? stops().filter((stop) => stop.slug !== slug) : []);
