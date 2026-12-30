import type { Metadata } from "next";
import Link from "next/link";
import BreadcrumbWidget from "@/components/BreadcrumbWidget";
import CardStyle from "@/components/cards/CardStyle";
import FilmFilters, { type Filters } from "@/components/FilmFilters";
import Pager from "@/components/Pager";
import { data, read } from "@/lib/api";
import type { Film, Page } from "@/lib/types";

export const metadata: Metadata = { title: "Films", description: "Browse human-rights and festival films by subject, language, country and price.", alternates: { canonical: "/films" } };

const KEYS = ["theme", "access", "language", "subtitles", "country", "format", "sort", "genre"];

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function FilmsPage({ searchParams }: Props) {
  const given = await searchParams;
  const chosen: Record<string, string> = {};
  for (const key of KEYS) if (typeof given[key] === "string" && given[key]) chosen[key] = given[key] as string;
  const page = Math.max(1, Number(given.page) || 1);

  const [filters, films] = await Promise.all([data<Filters>("films/filters"), read<Page<Film>>(`films?${new URLSearchParams({ ...chosen, page: String(page) })}`)]);
  const subject = filters.themes.find((theme) => theme.slug === chosen.theme);
  const { total } = films.meta;

  return (
    <>
      <BreadcrumbWidget title={subject?.name ?? "Films"} lead={(subject as { description?: string } | undefined)?.description ?? "Each film shows who may watch it, where, and in which languages before you press play."} />
      <div className="container-fluid">
        <FilmFilters filters={filters} chosen={chosen} />
        {total > 0 ? (
          <>
            <p className="text-quiet mb-4" role="status">
              {total === 1 ? "1 film" : `${total} films`}
              {Object.keys(chosen).length > 0 && (
                <Link className="iq-view-all ms-3" href="/films">
                  Clear filters
                </Link>
              )}
            </p>
            <div className="card-style-grid">
              {films.data.map((film, index) => (
                <CardStyle key={film.id} film={film} heading="h2" first={index < 4} />
              ))}
            </div>
            <Pager page={films.meta.page} pages={films.meta.pages} address={(to) => `/films?${new URLSearchParams({ ...chosen, page: String(to) })}`} />
          </>
        ) : (
          <div className="pact-empty">
            <h2>No film matches all of that</h2>
            <p>Take one filter away and look again. New films arrive as rights are agreed.</p>
            <Link className="btn btn-outline-light" href="/films">
              Clear filters
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
