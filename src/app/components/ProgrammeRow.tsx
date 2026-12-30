"use client";

import Image from "@/components/Picture";
import Link from "next/link";
import { useSession } from "@/ClientLayout";
import { accessText } from "@/components/cards/CardStyle";
import SaveButton from "@/components/SaveButton";
import { programmeLine } from "@/lib/format";
import type { Film } from "@/lib/types";

/** One film in a printed-style programme. */
export default function ProgrammeRow({ film, hasPass }: { film: Film; hasPass: boolean }) {
  const { country } = useSession();
  const recognition = [film.award, film.premiere].filter(Boolean).join(", ");
  return (
    <li className="programme-row">
      <div className="programme-still">{film.still && <Image src={film.still} alt="" fill sizes="(max-width: 576px) 7rem, 13rem" />}</div>
      <div>
        <h3>
          <Link href={`/films/${film.slug}`}>{film.title}</Link>
        </h3>
        {film.hook && <p className="hook">{film.hook}</p>}
        <p className="facts">{programmeLine(film)}</p>
        {recognition && <p className="recognition">{recognition}</p>}
      </div>
      <div className="programme-access">
        <span>{film.in_pass ? (hasPass ? "Yours with your pass" : "In the pass") : accessText(film, country)}</span>
        {film.in_pass && !hasPass && film.access.kind !== "pass" && film.access.kind !== "closed" && <span className="text-quiet">{accessText(film, country)}</span>}
      </div>
      <SaveButton film={film} />
    </li>
  );
}
