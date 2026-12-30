import type { Metadata } from "next";
import Image from "@/components/Picture";
import Link from "next/link";
import CardStyle from "@/components/cards/CardStyle";
import CastCard from "@/components/cards/CastCard";
import EpisodeCard from "@/components/cards/EpisodeCard";
import { FilmAction, FilmWays } from "@/components/film/FilmActions";
import TrailerButton from "@/components/film/TrailerButton";
import { Laurel } from "@/components/Laurel";
import SaveButton from "@/components/SaveButton";
import SectionSlider from "@/components/slider/SectionSlider";
import { read } from "@/lib/api";
import { joined, programmeLine } from "@/lib/format";
import type { Film, FilmDetail } from "@/lib/types";

type Props = { params: Promise<{ slug: string }> };
type Answer = { data: FilmDetail; related: Film[] };

const find = async ({ params }: Props) => read<Answer>(`films/${encodeURIComponent((await params).slug)}`);
const FORMAT: Record<string, string> = { feature: "Feature", short: "Short", series: "Series" };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { data: film } = await find(props);
  const description = film.hook ?? film.synopsis?.slice(0, 160) ?? undefined;
  return { title: film.title, description, alternates: { canonical: `/films/${film.slug}` }, openGraph: { title: film.title, description, images: film.still ? [film.still] : [], type: "video.movie" } };
}

export default async function FilmPage(props: Props) {
  const { data: film, related } = await find(props);
  const genres = film.genres.map((genre) => genre.name);
  const structured = {
    "@context": "https://schema.org",
    "@type": film.format === "series" ? "TVSeries" : "Movie",
    name: film.title,
    description: film.hook ?? undefined,
    image: film.poster ?? undefined,
    dateCreated: film.year ? String(film.year) : undefined,
    duration: film.runtime ? `PT${film.runtime}M` : undefined,
    countryOfOrigin: film.countries.map((country) => ({ "@type": "Country", name: country.name })),
    // The people list is already empty when credits are withheld.
    director: film.people.filter((person) => person.role === "Director").map((person) => ({ "@type": "Person", name: person.name })),
  };

  return (
    <article className="film-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replace(/</g, "\\u003c") }} />
      <div className="pact-hero">
        <div className="hero-still">{film.still && <Image src={film.still} alt={`Still from ${film.title}`} fill sizes="100vw" priority />}</div>
        <div className="container-fluid hero-under">
          <div className="pact-note">
            <h1>{film.title}</h1>
            {film.original_title && film.original_title !== film.title && <p className="film-original">{film.original_title}</p>}
            {film.hook && <p className="note-hook">{film.hook}</p>}
            <p className="note-facts">{programmeLine(film)}</p>
            {film.credit && <p className="film-credit">{film.credit}</p>}
            <FilmAction film={film} />
          </div>
          <div className="film-side">
            {film.festivals.length > 0 && (
              <ul className="pact-laurels">
                {film.festivals.map((entry) => (
                  <li key={`${entry.festival_slug}-${entry.edition_slug}`}>
                    <Laurel entry={entry} />
                  </li>
                ))}
              </ul>
            )}
            <div className="buttons">
              {film.has_trailer && <TrailerButton slug={film.slug} title={film.title} />}
              <SaveButton film={film} label />
            </div>
          </div>
        </div>
      </div>

      <div className="container-fluid">
        <div className="film-body">
          <div>
            {film.synopsis && (
              <section>
                <h2>About the film</h2>
                <p className="synopsis">{film.synopsis}</p>
              </section>
            )}
            {film.content_note && (
              <section className="film-section">
                <h2>Before you watch</h2>
                <p className="mb-0">{film.content_note}</p>
              </section>
            )}
            {film.seasons.map((season) => (
              <section className="film-section" key={season.id}>
                <h2>{season.name}</h2>
                <ul className="list-unstyled mb-0">
                  {season.episodes.map((episode) => (
                    <EpisodeCard key={episode.id} episode={episode} slug={film.slug} canWatch={film.viewer.can_watch} />
                  ))}
                </ul>
              </section>
            ))}
            {film.people.length > 0 && (
              <section className="film-section">
                <h2>People</h2>
                <ul className="people">
                  {film.people.map((person) => (
                    <li key={`${person.id}-${person.role}`}>
                      <CastCard person={person} />
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {film.credits_withheld && (
              <section className="film-section">
                <h2>People</h2>
                <p className="mb-0">The people who made this film asked us not to name them. Please do not guess in public.</p>
              </section>
            )}
          </div>
          <aside>
            <FilmWays film={film} />
            <h2 className="mt-5">Details</h2>
            <dl className="pact-facts">
              <dt>Spoken</dt>
              <dd>{film.audio.length ? joined(film.audio.map((item) => item.name)) : "No spoken words"}</dd>
              <dt>Subtitles</dt>
              <dd>{film.subtitles.length ? joined(film.subtitles.map((item) => item.name)) : "None"}</dd>
              <dt>Captions</dt>
              <dd>{film.captions.length ? `${joined(film.captions.map((item) => item.name))}, with sounds described` : "None"}</dd>
              {(film.format || genres.length > 0) && (
                <>
                  <dt>Kind</dt>
                  <dd>{joined([FORMAT[film.format ?? ""], ...genres].filter(Boolean))}</dd>
                </>
              )}
              {film.age_rating && (
                <>
                  <dt>Age guidance</dt>
                  <dd>{film.age_rating}</dd>
                </>
              )}
              {film.themes.length > 0 && (
                <>
                  <dt>About</dt>
                  <dd>
                    {film.themes.map((theme, index) => (
                      <span key={theme.slug}>
                        {index > 0 && ", "}
                        <Link className="iq-view-all" href={`/films?theme=${theme.slug}`}>
                          {theme.name}
                        </Link>
                      </span>
                    ))}
                  </dd>
                </>
              )}
              {film.publisher && (
                <>
                  <dt>Published by</dt>
                  <dd>
                    <Link className="iq-view-all" href={`/publishers/${film.publisher.slug}`}>
                      {film.publisher.name}
                    </Link>
                  </dd>
                </>
              )}
            </dl>
          </aside>
        </div>
      </div>

      {related.length > 0 && (
        <SectionSlider title="Films near this one">
          {related.map((item) => (
            <CardStyle key={item.id} film={item} />
          ))}
        </SectionSlider>
      )}
    </article>
  );
}
