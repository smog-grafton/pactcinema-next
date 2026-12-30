import type { Film, FilmDetail, Laurel, Place } from "./types";

const list = new Intl.ListFormat("en-GB", { type: "conjunction" });
const names = (places: Place[]) => list.format(places.map((place) => place.name));

export const joined = (words: string[]) => list.format(words);

export const minutes = (count: number | null | undefined) => (count ? `${count} minute${count === 1 ? "" : "s"}` : null);

/** Countries and year, the way a festival catalogue prints them: "Nepal and India, 2023". */
export const origin = (film: Pick<Film, "countries" | "year">) => [names(film.countries), film.year].filter(Boolean).join(", ");

/** "In Nepali with English and French subtitles". Subtitles and captions are different things, so they are named apart. */
export function languages(film: Pick<Film, "audio"> & Partial<Pick<FilmDetail, "subtitles" | "captions">>) {
  const spoken = film.audio.length ? `In ${names(film.audio)}` : "";
  const extra = [
    film.subtitles?.length ? `${names(film.subtitles)} subtitles` : "",
    film.captions?.length ? `${names(film.captions)} captions` : "",
  ].filter(Boolean);
  if (!spoken) return extra.length ? `With ${extra.join(" and ")}` : "";

  return extra.length ? `${spoken} with ${extra.join(" and ")}` : spoken;
}

export function programmeLine(film: Film & Partial<FilmDetail>) {
  return [origin(film), minutes(film.runtime), languages(film)].filter(Boolean).map((part) => `${part}.`).join(" ");
}

export const laurelText = (laurel: Laurel) => {
  const where = `${laurel.festival}${laurel.year ? ` ${laurel.year}` : ""}`;
  return laurel.award ? `${laurel.award}, ${where}` : laurel.premiere ? `${laurel.premiere}, ${where}` : where;
};

const NO_CENTS = ["UGX", "RWF", "TZS", "XOF", "XAF"];

export function money(currency: string, amount: number | string) {
  const digits = NO_CENTS.includes(currency) ? 0 : 2;
  return `${currency} ${Number(amount).toLocaleString("en", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

const USES: Record<string, string> = { UG: "UGX", KE: "KES", RW: "RWF", TZ: "TZS", GH: "GHS", NG: "NGN", ZA: "ZAR", ZM: "ZMW", GB: "GBP", US: "USD", SN: "XOF", CI: "XOF", BJ: "XOF", ML: "XOF", TG: "XOF", BF: "XOF", NE: "XOF", CM: "XAF", GA: "XAF", CG: "XAF", TD: "XAF" };
const EURO = ["AT", "BE", "HR", "CY", "EE", "FI", "FR", "DE", "GR", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PT", "SK", "SI", "ES"];

/** The currency to show first. The person can always pay in another one that is on offer. */
export function localCurrency(available: string[], country?: string | null) {
  const own = country ? (USES[country] ?? (EURO.includes(country) ? "EUR" : "USD")) : "USD";
  return available.includes(own) ? own : available.includes("USD") ? "USD" : available[0];
}

export function localPrice(prices: Record<string, number | string> | null | undefined, country?: string | null) {
  const currencies = Object.keys(prices ?? {});
  if (!currencies.length) return null;
  const currency = localCurrency(currencies, country);
  return money(currency, prices![currency]);
}

/** A calendar day. Festival dates belong to the festival, so they do not move with the visitor's clock. */
export const day = (iso: string | null | undefined, options: Intl.DateTimeFormatOptions = {}) =>
  iso ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC", ...options }).format(new Date(iso)) : "";

/** "26 December 2026 to 16 January 2027", leaving out what repeats. */
export function span(from: string | null, to: string | null) {
  if (!from || !to) return day(from ?? to);
  const [a, b] = [new Date(from), new Date(to)];
  const sameYear = a.getUTCFullYear() === b.getUTCFullYear();
  const sameMonth = sameYear && a.getUTCMonth() === b.getUTCMonth();
  return `${day(from, sameMonth ? { month: undefined, year: undefined } : sameYear ? { year: undefined } : {})} to ${day(to)}`;
}

/** "Open worldwide" or "Open in Uganda and Kenya". */
export const openTo = (territory?: string) => (!territory ? "" : /^worldwide$/i.test(territory) ? "Open worldwide" : `Open in: ${territory}`);

/** Whether a page is the linked page or one below it: /publishers is not below /publish. */
export const within = (path: string, href: string) => path === href || path.startsWith(`${href}/`);
