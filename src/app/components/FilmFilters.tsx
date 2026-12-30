"use client";

import { useRouter } from "next/navigation";
import { useRef, useTransition } from "react";
import type { Named, Place } from "@/lib/types";

export type Filters = { genres: Named[]; themes: Named[]; languages: Place[]; subtitles: Place[]; countries: Place[] };
type Props = { filters: Filters; chosen: Record<string, string> };

const pick = (list: Place[]) => list.map((item) => [item.code, item.name] as const);
const named = (list: Named[]) => list.map((item) => [item.slug, item.name] as const);

/** A plain form, so it works before the page's scripts have loaded. After that it follows each choice at once. */
export default function FilmFilters({ filters, chosen }: Props) {
  const form = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const [busy, start] = useTransition();

  const fields = [
    { name: "theme", label: "About", any: "Any subject", options: named(filters.themes) },
    { name: "access", label: "To watch", any: "Any way", options: [["free", "Free"], ["rent", "For rent"]] as const },
    { name: "language", label: "Spoken language", any: "Any language", options: pick(filters.languages) },
    { name: "subtitles", label: "Subtitles or captions", any: "Any", options: pick(filters.subtitles) },
    { name: "country", label: "Made in", any: "Any country", options: pick(filters.countries) },
    { name: "format", label: "Length", any: "Any length", options: [["feature", "Feature"], ["short", "Short"], ["series", "Series"]] as const },
    { name: "sort", label: "Order", any: "Newest here", options: [["title", "Title"], ["year", "Year made"]] as const },
  ];

  function follow() {
    const query = new URLSearchParams();
    new FormData(form.current!).forEach((value, key) => value && query.set(key, String(value)));
    start(() => router.push(`/films${query.size ? `?${query}` : ""}`, { scroll: false }));
  }

  return (
    <form ref={form} action="/films" className="film-filters" aria-busy={busy} onChange={follow} key={JSON.stringify(chosen)}>
      {fields.map((field) => (
        <label key={field.name}>
          <span>{field.label}</span>
          <select name={field.name} defaultValue={chosen[field.name] ?? ""} className="form-select">
            <option value="">{field.any}</option>
            {field.options.map(([value, text]) => (
              <option key={value} value={value}>
                {text}
              </option>
            ))}
          </select>
        </label>
      ))}
      <noscript>
        <button className="btn btn-primary">Show films</button>
      </noscript>
    </form>
  );
}
