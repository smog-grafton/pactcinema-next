import type { Metadata } from "next";
import Link from "next/link";
import CardStyle from "@/components/cards/CardStyle";
import { data, read } from "@/lib/api";
import type { Film, Page } from "@/lib/types";
import type { Filters } from "@/components/FilmFilters";

export const metadata: Metadata = { title: "Search", robots: { index: false } };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const given = (await searchParams).q;
  const q = typeof given === "string" ? given.trim().slice(0, 80) : "";
  const [found, filters] = await Promise.all([q ? read<Page<Film>>(`films?${new URLSearchParams({ q, per_page: "48" })}`) : null, data<Filters>("films/filters")]);

  return (
    <div className="container-fluid">
      <form action="/search" role="search" className="search-form">
        <label htmlFor="q">
          <h1>Search</h1>
        </label>
        <div className="search-field">
          <input id="q" name="q" type="search" defaultValue={q} className="form-control" placeholder="A title, a filmmaker or a subject" autoComplete="off" autoFocus={!q} maxLength={80} />
          <button className="btn btn-primary">Search</button>
        </div>
      </form>

      {found && found.data.length > 0 && (
        <>
          <p className="text-quiet mb-4" role="status">
            {found.meta.total === 1 ? "1 film" : `${found.meta.total} films`} for “{q}”
          </p>
          <div className="card-style-grid">
            {found.data.map((film) => (
              <CardStyle key={film.id} film={film} heading="h2" />
            ))}
          </div>
        </>
      )}

      {(!found || found.data.length === 0) && (
        <div className="pact-empty">
          {found && (
            <>
              <h2>Nothing for “{q}”</h2>
              <p>Check the spelling, or start from a subject. Some films hide their credits to keep people safe, so a name may not find them.</p>
            </>
          )}
          <ul className="subject-links">
            {filters.themes.map((theme) => (
              <li key={theme.slug}>
                <Link href={`/films?theme=${theme.slug}`}>{theme.name}</Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
