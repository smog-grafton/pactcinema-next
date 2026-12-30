"use client";

import Image from "@/components/Picture";
import Link from "next/link";
import { useSession } from "@/ClientLayout";
import { LaurelLine } from "@/components/Laurel";
import SaveButton from "@/components/SaveButton";
import { day, localPrice, minutes, origin } from "@/lib/format";
import type { Film } from "@/lib/types";

export function accessText(film: Pick<Film, "access">, country: string | null) {
  const { kind, label, prices, opens_at } = film.access;
  if (kind === "rent") return `Rent for ${localPrice(prices, country) ?? "a small fee"}`;
  if (kind === "soon" && opens_at) return `Opens ${day(opens_at, { year: undefined })}`;
  return label;
}

type Props = { film: Film; shape?: "still" | "poster"; note?: string | null; heading?: "h2" | "h3"; first?: boolean };

const CardStyle = ({ film, shape = "still", note, heading: Heading = "h3", first = false }: Props) => {
  const { country } = useSession();
  const image = shape === "poster" ? film.poster : film.still;
  const quiet = ["soon", "enquire", "closed"].includes(film.access.kind);

  return (
    <article className={`iq-card ${shape === "still" ? "landscape-card" : ""}`}>
      <div className={`img-box ${image ? "" : "is-empty"}`}>
        {image ? (
          <Image src={image} alt="" fill sizes={shape === "still" ? "(max-width: 576px) 90vw, 24rem" : "(max-width: 576px) 45vw, 15rem"} priority={first} />
        ) : (
          film.title
        )}
      </div>
      <div className="card-description">
        <SaveButton film={film} />
        <Heading className="iq-title">
          <Link href={`/films/${film.slug}`}>{film.title}</Link>
        </Heading>
        <p className="card-facts">{[origin(film), minutes(film.runtime)].filter(Boolean).join(". ")}</p>
        {film.laurel && <LaurelLine entry={film.laurel} />}
        {note && <p className="card-note">{note}</p>}
        <p className={`card-access ${quiet ? "is-quiet" : ""}`}>{accessText(film, country)}</p>
      </div>
    </article>
  );
};

export default CardStyle;
