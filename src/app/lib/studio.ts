import "server-only";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { maybe, me } from "./api";
import type { Me, Membership } from "./types";

export const PUBLISHER_COOKIE = "pact_publisher";

const chosen = cache(async (user: Me): Promise<Membership> => {
  const wanted = Number((await cookies()).get(PUBLISHER_COOKIE)?.value);
  return user.publishers.find((publisher) => publisher.id === wanted) ?? user.publishers[0];
});

/** The publisher this person is working for. Sends them to sign in or to apply when there is none. */
export async function studio(address = "/studio"): Promise<{ user: Me; publisher: Membership }> {
  const user = await me();
  if (!user) redirect(`/login?next=${encodeURIComponent(address)}`);
  if (!user.publishers.length) redirect("/studio/apply");
  return { user, publisher: await chosen(user) };
}

/**
 * A film or edition by its number. Emails link here without saying whose it is, so someone
 * who works for two publishers may arrive with the other one selected.
 */
export async function find<T>(path: string, address: string): Promise<{ publisher: Membership; item: T }> {
  const { user, publisher } = await studio(address);
  for (const each of [publisher, ...user.publishers.filter((other) => other !== publisher)]) {
    const answer = await maybe<{ data: T }>(`studio/${each.id}/${path}`);
    if (answer) return { publisher: each, item: answer.data };
  }
  notFound();
}

export const may = {
  content: (publisher: Membership) => ["owner", "editor"].includes(publisher.role) && open(publisher),
  money: (publisher: Membership) => ["owner", "finance"].includes(publisher.role),
  owner: (publisher: Membership) => publisher.role === "owner" && open(publisher),
};
export const open = (publisher: Membership) => !["suspended", "rejected"].includes(publisher.status);
