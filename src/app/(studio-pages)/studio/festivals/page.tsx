import type { Metadata } from "next";
import Link from "next/link";
import FestivalForm from "@/components/studio/FestivalForm";
import StudioHead from "@/components/studio/StudioHead";
import { data, read } from "@/lib/api";
import { may, studio } from "@/lib/studio";
import type { Places, StudioFestival } from "@/lib/studio-types";
import { WINDOW } from "@/lib/studio-words";

export const metadata: Metadata = { title: "Festivals" };

export default async function StudioFestivalsPage() {
  const { publisher } = await studio("/studio/festivals");
  const [festivals, places] = await Promise.all([data<StudioFestival[]>(`studio/${publisher.id}/festivals`), read<Places>("countries")]);
  const edits = may.content(publisher);

  return (
    <>
      <StudioHead title="Festivals" lead="Each festival has editions. An edition has its dates, its programme and, if you want, a pass." />
      {festivals.map((festival) => (
        <section key={festival.id}>
          <div className="section-head">
            <h2 className="main-title">
              <Link href={`/studio/festivals/${festival.id}`}>{festival.name}</Link>
            </h2>
            <Link className="iq-view-all" href={`/studio/festivals/${festival.id}`}>
              {edits ? "Edit festival or add an edition" : "Open festival"}
            </Link>
          </div>
          {festival.editions.length ? (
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
        </section>
      ))}
      {edits && (
        <section>
          {festivals.length > 0 ? (
            <details className="studio-more">
              <summary>Add another festival</summary>
              <FestivalForm publisher={publisher.id} countries={places.data} />
            </details>
          ) : (
            <>
              <h2 className="main-title">Add your festival</h2>
              <FestivalForm publisher={publisher.id} countries={places.data} />
            </>
          )}
        </section>
      )}
      {!edits && !festivals.length && <p>No festivals yet.</p>}
    </>
  );
}
