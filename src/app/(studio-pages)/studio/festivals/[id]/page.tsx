import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import EditionForm from "@/components/studio/EditionForm";
import FestivalForm from "@/components/studio/FestivalForm";
import FestivalPoster from "@/components/studio/FestivalPoster";
import StudioHead from "@/components/studio/StudioHead";
import { data, read } from "@/lib/api";
import { may, studio } from "@/lib/studio";
import type { Options, Places, StudioFestival } from "@/lib/studio-types";
import { WINDOW } from "@/lib/studio-words";

export const metadata: Metadata = { title: "Festival" };

export default async function StudioFestivalPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const { publisher } = await studio(`/studio/festivals/${id}`);
  const [festivals, places, options] = await Promise.all([data<StudioFestival[]>(`studio/${publisher.id}/festivals`), read<Places>("countries"), data<Options>("studio/options")]);
  const festival = festivals.find((each) => each.id === id);
  if (!festival) notFound();
  const edits = may.content(publisher);

  return (
    <>
      <StudioHead title={festival.name} back={{ href: "/studio/festivals", name: "Festivals" }}>
        <Link className="btn btn-outline-light" href={`/festivals/${festival.slug}`}>
          See its page
        </Link>
      </StudioHead>
      <section>
        <h2 className="main-title">Editions</h2>
        {festival.editions.length > 0 ? (
          <ul className="studio-rows">
            {festival.editions.map((edition) => (
              <li key={edition.id}>
                <Link href={`/studio/editions/${edition.id}`}>
                  {edition.name}, {edition.year}
                </Link>
                <span>{WINDOW[edition.state] ?? edition.state}</span>
                <span className={`pact-state ${edition.published ? "is-good" : ""}`}>{edition.published ? "On the site" : "Hidden"}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p>No editions yet.</p>
        )}
        {edits && (
          <details className="studio-more" open={!festival.editions.length}>
            <summary>Add an edition</summary>
            <EditionForm address={`studio/${publisher.id}/festivals/${festival.id}/editions`} currencies={options.currencies} />
          </details>
        )}
      </section>
      <section>
        <h2 className="main-title">About the festival</h2>
        <FestivalForm publisher={publisher.id} festival={festival} countries={places.data} locked={!edits} />
      </section>
      <section>
        <FestivalPoster address={`studio/${publisher.id}/festivals/${festival.id}/poster`} image={festival.poster} locked={!edits} />
      </section>
    </>
  );
}
