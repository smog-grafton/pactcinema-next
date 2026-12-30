"use client";

import { useState } from "react";
import type { Membership, Place, SiteConfig } from "@/lib/types";
import type { Options, StudioFilm } from "@/lib/studio-types";
import { FORMAT, KIND } from "@/lib/studio-words";
import FilmDetails from "./FilmDetails";
import FilmDown from "./FilmDown";
import FilmNote from "./FilmNote";
import FilmPictures from "./FilmPictures";
import FilmTerms from "./FilmTerms";
import FilmTrailer from "./FilmTrailer";
import FilmVideo from "./FilmVideo";
import StudioHead from "./StudioHead";

type Props = { initial: StudioFilm; publisher: Membership; edits: boolean; options: Options; countries: Place[]; languages: Place[]; terms: SiteConfig["terms"] };

/** What every part of the editor needs: the film as the server last described it, and where to send changes. */
export type Part = { film: StudioFilm; setFilm: (film: StudioFilm) => void; address: string; locked: boolean; edits: boolean };

export default function FilmEditor({ initial, publisher, edits, options, countries, languages, terms }: Props) {
  const [film, setFilm] = useState(initial);
  const part: Part = { film, setFilm, address: `studio/${publisher.id}/films/${film.id}`, locked: !edits || !film.editable, edits };

  return (
    <>
      <StudioHead title={film.title} back={{ href: "/studio/films", name: "Films" }} lead={[FORMAT[film.format], KIND[film.kind]?.toLowerCase()].filter(Boolean).join(" ")} />
      <div className="studio-split is-form">
        <div>
          <FilmDetails {...part} options={options} countries={countries} />
          <FilmPictures {...part} />
          <FilmVideo {...part} languages={languages} />
          <FilmTrailer {...part} />
          <FilmTerms {...part} currencies={options.currencies} countries={countries} terms={terms} />
          <FilmDown {...part} />
        </div>
        <FilmNote {...part} approved={publisher.status === "approved"} />
      </div>
    </>
  );
}
