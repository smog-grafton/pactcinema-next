"use client";

import type { StudioFilm } from "@/lib/studio-types";
import type { Part } from "./FilmEditor";
import PictureField from "./PictureField";

export default function FilmPictures({ film, setFilm, address, locked }: Part) {
  const saved = (answer: unknown) => setFilm((answer as { data: StudioFilm }).data);

  return (
    <section id="pictures">
      <h2 className="main-title">Pictures</h2>
      <div className="picture-pair">
        <PictureField label="Still" about="A frame from the film, wide, at least 1600 pixels across. No text on it. The site uses this everywhere." image={film.still} address={`${address}/artwork`} fields={{ kind: "still" }} shape="16 / 9" locked={locked} onSaved={saved} />
        <PictureField label="Poster" about="Tall, two by three. Used when the film is shared or printed in a programme." image={film.poster} address={`${address}/artwork`} fields={{ kind: "poster" }} shape="2 / 3" locked={locked} onSaved={saved} />
      </div>
      {!locked && <p className="measure text-quiet">Check that nobody at risk can be recognised in either picture. They are public as soon as the film is.</p>}
    </section>
  );
}
