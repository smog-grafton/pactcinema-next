import type { Metadata } from "next";
import Image from "@/components/Picture";
import Link from "next/link";
import { Suspense } from "react";
import Alert from "@/components/Alert";
import PassButton from "@/components/PassButton";
import ProgrammeRow from "@/components/ProgrammeRow";
import { data } from "@/lib/api";
import { day, span } from "@/lib/format";
import type { EditionDetail } from "@/lib/types";

type Props = { params: Promise<{ slug: string; edition: string }> };
const find = async ({ params }: Props) => {
  const { slug, edition } = await params;
  return data<EditionDetail>(`festivals/${encodeURIComponent(slug)}/${encodeURIComponent(edition)}`);
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const edition = await find(props);
  const title = `${edition.festival?.name}, ${edition.name}`;
  return { title, description: edition.description ?? undefined, alternates: { canonical: `/festivals/${edition.festival?.slug}/${edition.slug}` }, openGraph: { title, images: edition.poster ? [edition.poster] : [] } };
}

export default async function EditionPage(props: Props) {
  const edition = await find(props);
  const festival = edition.festival!;
  const place = [festival.city, festival.country?.name].filter(Boolean).join(", ");
  const past = !["open", "upcoming"].includes(edition.state);

  return (
    <article>
      <div className="pact-hero">
        <div className="hero-still">{edition.poster && <Image src={edition.poster} alt="" fill sizes="100vw" priority />}</div>
        <div className="container-fluid hero-under">
          <div className="pact-note">
            <p className="mb-2">
              <Link href={`/festivals/${festival.slug}`}>{festival.name}</Link>
            </p>
            <h1>{edition.name}</h1>
            {edition.theme && <p className="note-hook">{edition.theme}</p>}
            <p className="note-facts">
              {[span(edition.starts_at, edition.ends_at), place, edition.films === 1 ? "1 film" : `${edition.films} films`].filter(Boolean).join(". ")}.
            </p>
            {edition.my_pass ? (
              <div className="mt-4">
                <Alert kind="good">
                  You have a pass. {edition.state === "open" ? `It is open until ${day(edition.my_pass.ends_at)}.` : `The films open on ${day(edition.starts_at)}.`}
                </Alert>
              </div>
            ) : past ? (
              <p className="mt-3 mb-0">This edition has ended. Some of its films can still be watched or booked one by one.</p>
            ) : (
              edition.pass && (
                <div className="note-actions">
                  <Suspense>
                    <PassButton edition={edition} />
                  </Suspense>
                  <span className="note-price">
                    Opens {edition.in_pass} of {edition.films} films
                  </span>
                </div>
              )
            )}
          </div>
          {edition.description && <p className="edition-about">{edition.description}</p>}
        </div>
      </div>

      <div className="container-fluid programme" id="programme">
        {edition.sections.map((section, index) => (
          <section key={index} className="programme-section">
            <div className="programme-head">
              <h2>{section.name}</h2>
              {section.intro && <p>{section.intro}</p>}
            </div>
            <ul>
              {section.films.map((film) => (
                <ProgrammeRow key={film.id} film={film} hasPass={!!edition.my_pass} />
              ))}
            </ul>
          </section>
        ))}
        {!edition.sections.length && (
          <div className="pact-empty">
            <h2>The programme is not out yet</h2>
            <p>The festival is still confirming its films. Come back closer to {day(edition.starts_at)}.</p>
          </div>
        )}
      </div>
    </article>
  );
}
