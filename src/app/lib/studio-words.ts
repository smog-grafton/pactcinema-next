import type { FilmState, Use } from "./studio-types";

/** One wording for each state and use, everywhere in the studio. */

type Tone = "" | "is-good" | "is-wait" | "is-bad";

export const FILM_STATE: Record<FilmState, [string, Tone]> = {
  draft: ["Draft", ""],
  in_review: ["Being checked", "is-wait"],
  changes_requested: ["Needs a change", "is-bad"],
  listed: ["On the site", "is-good"],
  unlisted: ["Not on the site", ""],
  withdrawn: ["Taken down", "is-bad"],
};

export const TERMS_STATE: Record<string, [string, Tone]> = {
  draft: ["Being checked", "is-wait"],
  proposed: ["Being checked", "is-wait"],
  active: ["In force", "is-good"],
  paused: ["Paused", ""],
  ended: ["Ended", ""],
};

export const REQUEST_STATE: Record<string, [string, Tone]> = {
  new: ["New", "is-wait"],
  in_review: ["Being checked", "is-wait"],
  quoted: ["Quoted", "is-wait"],
  accepted: ["Accepted", "is-good"],
  booked: ["Booked", "is-good"],
  completed: ["Shown", "is-good"],
  declined: ["Declined", ""],
  cancelled: ["Cancelled", ""],
};

export const PAYOUT_STATE: Record<string, [string, Tone]> = {
  requested: ["Asked for", "is-wait"],
  approved: ["On its way", "is-wait"],
  paid: ["Paid", "is-good"],
  rejected: ["Not paid", "is-bad"],
};

export const WINDOW: Record<string, string> = { undated: "No dates yet", upcoming: "Opens later", open: "Open now", closed: "Closed" };

export const USE: Record<Use, { name: string; about: string }> = {
  rental: { name: "Rent at home", about: "One household pays to watch for a set number of hours." },
  free: { name: "Watch free", about: "Anyone in the countries you allow can watch without paying." },
  festival: { name: "Festival programmes", about: "Festivals on PactCinema may include it in an edition and its pass." },
  education: { name: "Class use", about: "Schools and universities ask, and we agree a price with you." },
  screening: { name: "Group screenings", about: "Halls, cinemas and community groups ask for a date." },
};

export const KIND: Record<string, string> = { documentary: "Documentary", fiction: "Fiction", hybrid: "Hybrid", animation: "Animation" };
export const FORMAT: Record<string, string> = { feature: "Feature", short: "Short", series: "Series" };
export const ROLE: Record<string, { name: string; about: string }> = {
  owner: { name: "Owner", about: "Everything, including the team and this profile." },
  editor: { name: "Editor", about: "Films, festivals and requests. Cannot see money." },
  finance: { name: "Finance", about: "Money, statements and payouts. Can read the rest." },
};
