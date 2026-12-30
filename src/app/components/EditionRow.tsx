"use client";

import Image from "@/components/Picture";
import Link from "next/link";
import { useSession } from "@/ClientLayout";
import { day, localPrice, span } from "@/lib/format";
import type { Edition } from "@/lib/types";

export const editionAddress = (edition: Edition) => `/festivals/${edition.festival?.slug}/${edition.slug}`;

/** One festival edition: when it runs, how many films, and what a pass costs. */
export default function EditionRow({ edition, showFestival = true }: { edition: Edition; showFestival?: boolean }) {
  const { country } = useSession();
  const price = edition.pass && localPrice(edition.pass.prices, country);
  const place = edition.festival && [edition.festival.city, edition.festival.country?.name].filter(Boolean).join(", ");
  const when = { open: `On now, until ${day(edition.ends_at)}`, upcoming: span(edition.starts_at, edition.ends_at) }[edition.state] ?? `Ended ${day(edition.ends_at)}`;

  return (
    <article className="edition-row">
      <div className="edition-art">{edition.poster && <Image src={edition.poster} alt="" fill sizes="(max-width: 768px) 100vw, 26rem" />}</div>
      <div className="edition-text">
        <h3>
          <Link href={editionAddress(edition)}>{showFestival ? edition.festival?.name : edition.name}</Link>
        </h3>
        <p className="edition-theme">{showFestival ? [edition.name, edition.theme].filter(Boolean).join(": ") : edition.theme}</p>
        {showFestival && place && <p className="text-quiet mb-0">{place}</p>}
      </div>
      <div className="edition-when">
        <p className={edition.state === "open" ? "is-open" : ""}>{when}</p>
        <p>{edition.films === 1 ? "1 film" : `${edition.films} films`}</p>
        {price && edition.state !== "past" && <p>Pass: {price}</p>}
      </div>
    </article>
  );
}
