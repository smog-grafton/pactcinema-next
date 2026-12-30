import type { Membership, Place, Prices } from "./types";

/** What the publisher studio reads and writes. */

export type FilmState = "draft" | "in_review" | "changes_requested" | "listed" | "unlisted" | "withdrawn";
export type Use = "free" | "rental" | "festival" | "education" | "screening";

export type Balance = { earned: string; held: string; requested: string; available: string; paid: string };

export type Publisher = {
  id: number;
  name: string;
  slug: string;
  type: string;
  bio: string | null;
  website: string | null;
  country_code: string | null;
  logo: string | null;
  status: string;
  role: Membership["role"];
  review_note: string | null;
  contact: { name: string | null; email: string | null; phone: string | null; legal_name: string | null } | null;
};

export type Overview = {
  publisher: Publisher;
  films: Partial<Record<FilmState, number>> | [];
  plays: { day: string; plays: number }[];
  balances: Record<string, Balance> | [] | null;
  attention: { kind: "approval" | "changes" | "rights" | "payout"; text: string }[];
};

export type FilmRow = { id: number; title: string; slug: string; state: FilmState; format: string; year: number | null; still: string | null; has_video: boolean; plays: number; rights_end: string | null; updated_at: string };

export type Track = { id: number; kind: "subtitles" | "captions"; label: string };
export type Version = { id: number; episode_id: number | null; label: string; runtime: number | null; height: number | null; audio: string[]; approved: boolean; tracks: Track[] };
export type Episode = { id: number; season: string; number: number; title: string; summary: string };
export type StudioOffer = { id: number; type: Exclude<Use, "festival">; state: string; prices: Prices | [] | null; hours: number | null; territory: string };
export type Agreement = { reference: string; state: string; uses: Use[]; territory: string; starts_at: string | null; ends_at: string | null; protects_rentals: boolean };

export type StudioFilm = {
  id: number;
  slug: string;
  title: string;
  original_title: string | null;
  hook: string | null;
  synopsis: string;
  format: string;
  kind: string;
  production_year: number | null;
  country_codes: string[];
  public_credit: string | null;
  credits_withheld: boolean;
  content_note: string | null;
  age_rating: string | null;
  trailer: { kind: string; path: string | null; url: string | null; approved: boolean } | null;
  has_safety_note: boolean;
  genres: number[];
  themes: number[];
  still: string | null;
  poster: string | null;
  state: FilmState;
  editable: boolean;
  review_note: string | null;
  missing: string[];
  versions: Version[];
  episodes: Episode[];
  agreements: Agreement[];
  offers: StudioOffer[];
};

export type Options = { genres: { id: number; name: string }[]; themes: { id: number; name: string; description: string | null }[]; uses: Use[]; formats: string[]; kinds: string[]; currencies: string[] };
export type Places = { data: Place[]; languages: Place[] };

export type EditionBrief = { id: number; name: string; year: number; state: string; published: boolean };
export type StudioFestival = {
  id: number;
  slug: string;
  name: string;
  tagline: string | null;
  description: string | null;
  city: string | null;
  country_code: string | null;
  founded_year: number | null;
  website: string | null;
  poster: string | null;
  editions: EditionBrief[];
};

export type Entry = { id: number; title: string; state: FilmState; premiere: string | null; award: string | null; in_pass: boolean };
export type Section = { name: string; intro: string | null; films: Entry[] };
export type StudioEdition = {
  id: number;
  slug: string;
  name: string;
  year: number;
  theme: string | null;
  description: string | null;
  pass_enabled: boolean;
  pass_prices: Prices | [] | null;
  pass_note: string | null;
  festival: { id: number; name: string; slug: string };
  published: boolean;
  state: string;
  starts_at: string | null;
  ends_at: string | null;
  passes_sold: number;
  sections: Section[];
};

export type StudioRequest = { reference: string; film: string | null; type: "education" | "screening"; status: string; organisation: string; where: string; starts_on: string | null; audience_size: number | null; admission: string | null; created_at: string };
export type Member = { id: number; name: string; email: string; role: Membership["role"]; you: boolean };

export type Method = { id: number; type: "mobile_money" | "bank"; label: string; currency: string; default: boolean };
export type Money = {
  balances: Record<string, Balance> | [];
  terms: { publisher_share: number; cost_percent: number; hold_days: number; minimum_payout: Record<string, number> };
  by_film: { film: string; currency: string; sales: number; earned: string }[];
  methods: Method[];
  payouts: { reference: string; amount: string; status: string; note: string | null; created_at: string; paid_at: string | null }[];
};
export type StatementLine = { id: number; date: string; type: string; for: string; purpose: string | null; paid: string | null; yours: string; available_at: string | null };
