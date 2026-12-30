import type { Metadata } from "next";
import BreadcrumbWidget from "@/components/BreadcrumbWidget";
import CardStyle from "@/components/cards/CardStyle";
import { data } from "@/lib/api";
import type { Collection } from "@/lib/types";

type Props = { params: Promise<{ slug: string }> };
const find = async ({ params }: Props) => data<Collection>(`collections/${encodeURIComponent((await params).slug)}`);

export async function generateMetadata(props: Props): Promise<Metadata> {
  const collection = await find(props);
  return { title: collection.name, description: collection.intro ?? undefined, alternates: { canonical: `/collections/${collection.slug}` } };
}

export default async function CollectionPage(props: Props) {
  const collection = await find(props);
  return (
    <>
      <BreadcrumbWidget title={collection.name} lead={collection.intro} back={{ href: "/collections", name: "Collections" }}>
        {collection.curator && <p className="text-quiet mt-3 mb-0">Chosen by {collection.curator}</p>}
      </BreadcrumbWidget>
      <div className="container-fluid">
        <div className="card-style-grid">
          {collection.films.map((film, index) => (
            <CardStyle key={film.id} film={film} note={film.note} heading="h2" first={index < 4} />
          ))}
        </div>
      </div>
    </>
  );
}
