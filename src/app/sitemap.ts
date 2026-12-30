import type { MetadataRoute } from "next";
import { config, data, read } from "@/lib/api";
import type { Collection, Festival, Film, Page } from "@/lib/types";

export const dynamic = "force-dynamic";
const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/** Built from the live lists each time, so a withdrawn film leaves it at once. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const films: Film[] = [];
  for (let page = 1, pages = 1; page <= pages && page <= 100; page++) {
    const part = await read<Page<Film>>(`films?per_page=48&sort=title&page=${page}`);
    films.push(...part.data);
    pages = part.meta.pages;
  }
  const [festivals, collections, settings] = await Promise.all([data<Festival[]>("festivals"), data<Collection[]>("collections"), config()]);

  return [
    ...["", "/films", "/festivals", "/collections", "/screenings", "/classrooms", "/publish", "/help", "/contact"],
    ...films.map((film) => `/films/${film.slug}`),
    ...festivals.flatMap((festival) => [`/festivals/${festival.slug}`, ...festival.editions.map((edition) => `/festivals/${festival.slug}/${edition.slug}`)]),
    ...collections.map((collection) => `/collections/${collection.slug}`),
    ...settings.pages.map((page) => `/pages/${page.slug}`),
  ].map((path) => ({ url: site + path }));
}
