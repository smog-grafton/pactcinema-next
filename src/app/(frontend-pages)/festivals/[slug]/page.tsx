import type { Metadata } from "next";
import BreadcrumbWidget from "@/components/BreadcrumbWidget";
import EditionRow from "@/components/EditionRow";
import { data } from "@/lib/api";
import type { FestivalDetail } from "@/lib/types";

type Props = { params: Promise<{ slug: string }> };
const find = async ({ params }: Props) => data<FestivalDetail>(`festivals/${encodeURIComponent((await params).slug)}`);

export async function generateMetadata(props: Props): Promise<Metadata> {
  const festival = await find(props);
  return { title: festival.name, description: festival.tagline ?? undefined, alternates: { canonical: `/festivals/${festival.slug}` }, openGraph: { images: festival.poster ? [festival.poster] : [] } };
}

export default async function FestivalPage(props: Props) {
  const festival = await find(props);
  const place = [festival.city, festival.country?.name].filter(Boolean).join(", ");

  return (
    <>
      <BreadcrumbWidget title={festival.name} lead={festival.tagline} back={{ href: "/festivals", name: "Festivals" }}>
        <p className="text-quiet mt-3 mb-0">
          {[place, festival.founded && `since ${festival.founded}`].filter(Boolean).join(", ")}
          {festival.website && (
            <>
              {". "}
              <a className="iq-view-all" href={festival.website} rel="noopener noreferrer" target="_blank">
                Festival website
              </a>
            </>
          )}
        </p>
      </BreadcrumbWidget>
      <div className="container-fluid">
        {festival.description && <p className="pact-prose mb-5">{festival.description}</p>}
        <h2 className="main-title mb-3">Editions</h2>
        {festival.editions.length ? festival.editions.map((edition) => <EditionRow key={edition.id} edition={{ ...edition, festival }} showFestival={false} />) : <p>The first edition on PactCinema has not been announced yet.</p>}
      </div>
    </>
  );
}
