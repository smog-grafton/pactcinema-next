import type { Metadata } from "next";
import Link from "next/link";
import BreadcrumbWidget from "@/components/BreadcrumbWidget";
import EditionRow from "@/components/EditionRow";
import { data } from "@/lib/api";
import type { Edition, Festival } from "@/lib/types";

export const metadata: Metadata = { title: "Festivals", description: "Film festivals that open their programme on PactCinema, with dates, passes and every film.", alternates: { canonical: "/festivals" } };

export default async function FestivalsPage() {
  const festivals = await data<Festival[]>("festivals");
  const editions = festivals.flatMap((festival) => festival.editions.map((edition): Edition => ({ ...edition, festival: edition.festival ?? festival })));
  // Closing soonest, opening soonest, then most recently finished.
  const soonest = (key: "starts_at" | "ends_at") => (one: Edition, other: Edition) => (one[key] ?? "9").localeCompare(other[key] ?? "9");
  const groups = [
    { title: "On now", list: editions.filter((edition) => edition.state === "open").sort(soonest("ends_at")) },
    { title: "Coming up", list: editions.filter((edition) => edition.state === "upcoming").sort(soonest("starts_at")) },
    { title: "Past editions", list: editions.filter((edition) => !["open", "upcoming"].includes(edition.state)).sort(soonest("ends_at")).reverse() },
  ].filter((group) => group.list.length > 0);

  return (
    <>
      <BreadcrumbWidget title="Festivals" lead="Each festival chooses its own films and sets its own dates. A pass opens the films it covers for as long as the edition is online." />
      <div className="container-fluid">
        {groups.map((group) => (
          <section key={group.title} className="mb-5">
            <h2 className="main-title mb-3">{group.title}</h2>
            {group.list.map((edition) => (
              <EditionRow key={edition.id} edition={edition} />
            ))}
          </section>
        ))}
        {festivals.length > 0 && (
          <section>
            <h2 className="main-title mb-3">All festivals</h2>
            <ul className="theme-index">
              {festivals.map((festival) => (
                <li key={festival.id}>
                  <Link href={`/festivals/${festival.slug}`}>{festival.name}</Link>
                  <span>{festival.tagline}</span>
                  <span className="count">{festival.country?.name}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="pact-empty">
          <h2>Do you run a festival?</h2>
          <p>Open your programme to people who cannot travel to it. You choose the films, the countries and the price.</p>
          <Link className="btn btn-outline-light" href="/publish">
            Publish with us
          </Link>
        </section>
      </div>
    </>
  );
}
