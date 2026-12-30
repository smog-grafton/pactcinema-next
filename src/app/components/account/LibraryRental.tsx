"use client";

import Image from "@/components/Picture";
import Link from "next/link";
import When from "@/components/When";
import type { Film, Rental } from "@/lib/types";

export type LibraryItem = Rental & {
  id: number;
  film: Film | { title: string; slug: null; still?: undefined };
  state: "ready" | "started" | "finished" | "unavailable" | "revoked";
  reason: string | null;
  watch: string | null;
};

export default function LibraryRental({ item }: { item: LibraryItem }) {
  const { film } = item;
  return (
    <li>
      <div className="programme-still">{film.still && <Image src={film.still} alt="" fill sizes="13rem" />}</div>
      <div>
        <h3>{film.slug ? <Link href={`/films/${film.slug}`}>{film.title}</Link> : film.title}</h3>
        <p>
          {item.state === "ready" && (
            <>
              {item.hours} hours from when you press play.{" "}
              {item.until && (
                <>
                  Start by <When iso={item.until} />.
                </>
              )}
            </>
          )}
          {item.state === "started" && item.until && (
            <>
              Yours until <When iso={item.until} />.
            </>
          )}
          {item.state === "unavailable" && "This film cannot be played right now. If it does not come back before your rental ends, write to us for a refund."}
          {item.state === "finished" && (item.started ? "Finished." : "The time to start it has passed.")}
          {item.state === "revoked" && (item.reason === "refunded" ? "Refunded. Your payment went back to you." : (item.reason ?? "This rental was cancelled."))}
        </p>
      </div>
      {item.watch && (
        <Link className="btn btn-primary" href={item.watch}>
          <i className="ph-fill ph-play" aria-hidden="true" /> {item.state === "started" ? "Continue" : "Watch now"}
        </Link>
      )}
      {item.state === "unavailable" && (
        <Link className="btn btn-outline-light" href="/contact?about=payment">
          Write to us
        </Link>
      )}
    </li>
  );
}
