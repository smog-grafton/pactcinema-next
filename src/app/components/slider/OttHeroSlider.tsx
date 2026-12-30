"use client";

import Image from "@/components/Picture";
import Link from "next/link";
import { useState } from "react";
import { useSession } from "@/ClientLayout";
import { Laurel } from "@/components/Laurel";
import { localPrice, programmeLine } from "@/lib/format";
import type { Film } from "@/lib/types";

function Action({ film }: { film: Film }) {
  const { country } = useSession();
  const { kind } = film.access;
  if (kind === "free")
    return (
      <Link className="btn btn-primary" href={`/watch/${film.slug}`}>
        <i className="ph-fill ph-play" aria-hidden="true" /> Watch free
      </Link>
    );
  return (
    <Link className="btn btn-primary" href={`/films/${film.slug}`}>
      {kind === "rent" ? `Rent for ${localPrice(film.access.prices, country)}` : "See the film"}
    </Link>
  );
}

/** The films the programme team chose. Nothing moves until somebody picks another one. */
const OttHeroSlider = ({ films }: { films: Film[] }) => {
  const [index, setIndex] = useState(0);
  const film = films[index];
  if (!film) return null;

  return (
    <section className="pact-hero" aria-label="Featured films">
      <div className="hero-still">{film.still && <Image key={film.id} src={film.still} alt="" fill sizes="100vw" priority />}</div>
      <div className="container-fluid hero-under">
        <div className="pact-note" aria-live="polite">
          {film.laurel && <Laurel entry={film.laurel} />}
          <h2>
            <Link href={`/films/${film.slug}`}>{film.title}</Link>
          </h2>
          {film.hook && <p className="note-hook">{film.hook}</p>}
          <p className="note-facts">{programmeLine(film)}</p>
          <div className="note-actions">
            <Action film={film} />
            <Link href={`/films/${film.slug}`}>About this film</Link>
          </div>
        </div>
        {films.length > 1 && (
          <div className="hero-queue">
            <ul>
              {films.slice(0, 5).map((item, i) => (
                <li key={item.id}>
                  <button type="button" aria-pressed={i === index} onClick={() => setIndex(i)}>
                    <span className="thumb">{item.still && <Image src={item.still} alt="" fill sizes="12rem" />}</span>
                    <span className="name">{item.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
};

export default OttHeroSlider;
