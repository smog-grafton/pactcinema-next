import type { Metadata } from "next";
import Image from "@/components/Picture";
import Link from "next/link";
import State from "@/components/State";
import StudioHead from "@/components/studio/StudioHead";
import { data } from "@/lib/api";
import { day } from "@/lib/format";
import { may, studio } from "@/lib/studio";
import type { FilmRow } from "@/lib/studio-types";
import { FILM_STATE, FORMAT } from "@/lib/studio-words";

export const metadata: Metadata = { title: "Films" };

export default async function StudioFilmsPage() {
  const { publisher } = await studio("/studio/films");
  const films = await data<FilmRow[]>(`studio/${publisher.id}/films`);
  const edits = may.content(publisher);

  return (
    <>
      <StudioHead title="Films">
        {edits && (
          <Link className="btn btn-primary" href="/studio/films/new">
            Add a film
          </Link>
        )}
      </StudioHead>
      {films.length ? (
        <ul className="studio-films">
          {films.map((film) => (
            <li key={film.id}>
              <span className="still">{film.still && <Image src={film.still} alt="" fill sizes="10rem" />}</span>
              <div>
                <h2>
                  <Link href={`/studio/films/${film.id}`}>{film.title}</Link>
                </h2>
                <p>
                  {[FORMAT[film.format] ?? film.format, film.year].filter(Boolean).join(", ")}
                  {!film.has_video && ". No video yet"}
                </p>
              </div>
              <State of={FILM_STATE[film.state] ?? [film.state, ""]} />
              <p>{film.plays.toLocaleString("en")} plays</p>
              <p>{film.rights_end ? `Rights end ${day(film.rights_end, { month: "short" })}` : film.state === "listed" ? "No end date" : ""}</p>
            </li>
          ))}
        </ul>
      ) : (
        <div className="pact-empty pt-0">
          <h2>No films yet</h2>
          <p>Add the first one with only its title. You can upload the film and choose who may see it afterwards.</p>
        </div>
      )}
    </>
  );
}
