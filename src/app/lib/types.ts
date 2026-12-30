export type Named = { name: string; slug: string };
export type Place = { code: string; name: string };
export type Prices = Record<string, number>;

export type Laurel = {
  festival: string;
  festival_slug: string;
  edition: string;
  edition_slug: string;
  year: number | null;
  premiere: string | null;
  award: string | null;
};

export type AccessKind = "free" | "rent" | "pass" | "soon" | "enquire" | "closed";

export type Film = {
  id: number;
  slug: string;
  title: string;
  hook: string | null;
  format: string | null;
  kind: string;
  year: number | null;
  runtime: number | null;
  countries: Place[];
  poster: string | null;
  still: string | null;
  genres: (Named & { id: number })[];
  themes: Named[];
  audio: Place[];
  laurel: Laurel | null;
  access: { kind: AccessKind; label: string; prices?: Prices; opens_at?: string | null };
  note?: string | null;
  premiere?: string | null;
  award?: string | null;
  in_pass?: boolean;
};

export type OfferType = "free" | "rental" | "pass" | "education" | "screening";

export type Offer = {
  type: OfferType;
  state: "available" | "upcoming" | "ended" | string;
  territory?: string;
  opens_at: string | null;
  closes_at: string | null;
  funded_by?: string | null;
  prices?: Prices;
  hours?: number;
  start_by?: string;
  edition_id?: number;
  festival?: string;
  edition?: string;
  url?: string;
};

/** Before the first play "until" is the last moment to start; afterwards it is the end. */
export type Rental = { started: boolean; hours: number; until: string | null };

export type FilmDetail = Film & {
  original_title: string | null;
  synopsis: string | null;
  content_note: string | null;
  age_rating: string | null;
  credit: string | null;
  credits_withheld: boolean;
  people: { id: number; name: string; role: string; photo: string | null }[];
  subtitles: Place[];
  captions: Place[];
  publisher: Named | null;
  has_trailer: boolean;
  festivals: Laurel[];
  offers: Offer[];
  viewer: { can_watch: boolean; via: string | null; reason: string | null; message: string | null; rental: Rental | null };
  seasons: { id: number; name: string; episodes: { id: number; number: number; title: string; summary: string; still: string | null; ready: boolean }[] }[];
};

export type Edition = {
  id: number;
  slug: string;
  name: string;
  year: number | null;
  theme: string | null;
  poster: string | null;
  state: "open" | "upcoming" | "past" | string;
  starts_at: string | null;
  ends_at: string | null;
  films: number;
  pass: { prices: Prices; note: string | null } | null;
  festival: Omit<Festival, "editions"> | null;
};

export type EditionDetail = Edition & {
  description: string | null;
  in_pass: boolean;
  sections: { name: string | null; intro: string | null; films: Film[] }[];
  my_pass: { ends_at: string | null } | null;
};

export type Festival = {
  id: number;
  slug: string;
  name: string;
  tagline: string | null;
  city: string | null;
  country: Place | null;
  founded: number | null;
  logo: string | null;
  poster: string | null;
  editions: Edition[];
};

export type FestivalDetail = Festival & { description: string | null; website: string | null; publisher: Named | null };

export type Collection = { slug: string; name: string; intro: string | null; curator: string | null; poster: string | null; count?: number; films: Film[] };

export type Home = {
  featured: Film[];
  new: Film[];
  free: Film[];
  editions: Edition[];
  collections: Collection[];
  themes: (Named & { description: string | null; films: number })[];
};

export type Role = "owner" | "editor" | "finance";
export type Membership = { id: number; name: string; slug: string; type: string; status: string; role: Role };

export type Me = { id: number; name: string; email: string; verified: boolean; saved: number[]; publishers: Membership[] };

export type SiteConfig = {
  name: string;
  description: string | null;
  email: string | null;
  social: Record<string, string> | [];
  country: Place | null;
  currencies: Record<string, number>;
  terms: { publisher_share: number; cost_percent: number; hold_days: number; minimum_payout: Record<string, string | number> };
  /** Logos of the networks and cards that can be used today. */
  pay_with: string[];
  pages: Named[];
};

export type Page<T> = { data: T[]; meta: { page: number; pages: number; total: number } };

/* Checkout */
export type PayMethod = "mobile_money" | "card" | "bank";
export type Gateway = {
  slug: string;
  name: string;
  provider: string;
  help: string | null;
  type: "automatic" | "manual";
  methods: PayMethod[];
  /** A full address of the provider's logo. */
  logo: string | null;
  marks: Record<string, Partial<Record<PayMethod, string[]>>>;
  asks_network: boolean;
  /** Ways to pay that finish on the provider's own page. */
  leaves: PayMethod[];
  currencies: string[];
};
export type MobileMoney = { country: string; code: string; networks: { id: string; name: string; prefixes: string[] }[] };
export type Quote = {
  purpose: "rental" | "pass" | "screening";
  title: string;
  prices: Record<string, { amount: number; label: string }>;
  promise: { rental_hours?: number; start_by?: string; rights_end_at?: string | null; protected?: boolean; starts_at?: string | null; ends_at?: string | null; quote_terms?: string | null };
  gateways: Gateway[];
  mobile: Record<string, MobileMoney>;
};
export type Payment = {
  reference: string;
  title: string;
  purpose: string;
  status: "pending" | "processing" | "successful" | "failed" | "refunded" | string;
  stage: string;
  open: boolean;
  amount: string;
  method: PayMethod;
  provider: string;
  mark: string | null;
  phone: string | null;
  failure: string | null;
  redirect_url: string | null;
  return_path: string | null;
  manual: { instructions: string | null; details: { label: string; value: string }[]; receipt_sent: boolean } | null;
  slow: boolean;
  created_at: string;
};
