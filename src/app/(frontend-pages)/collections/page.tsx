import type { Metadata } from "next";
import BreadcrumbWidget from "@/components/BreadcrumbWidget";
import CardStyle from "@/components/cards/CardStyle";
import SectionSlider from "@/components/slider/SectionSlider";
import { data } from "@/lib/api";
import type { Collection } from "@/lib/types";

export const metadata: Metadata = { title: "Collections", description: "Films chosen by people who know the subject.", alternates: { canonical: "/collections" } };

export default async function CollectionsPage() {
  const collections = await data<Collection[]>("collections");
  return (
    <>
      <BreadcrumbWidget title="Collections" lead="Short lists put together by people who know the subject, with a reason for each film." />
      {collections.map((collection) => (
        <SectionSlider key={collection.slug} poster title={collection.name} intro={collection.intro} link={{ href: `/collections/${collection.slug}`, name: "Open the collection" }}>
          {collection.films.map((film) => (
            <CardStyle key={film.id} film={film} shape="poster" />
          ))}
        </SectionSlider>
      ))}
      {!collections.length && (
        <div className="container-fluid">
          <p>The first collection is being put together.</p>
        </div>
      )}
    </>
  );
}
