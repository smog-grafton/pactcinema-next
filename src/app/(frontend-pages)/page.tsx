import Link from "next/link";
import ContinueWatching from "@/components/ContinueWatching";
import EditionRow from "@/components/EditionRow";
import CardStyle from "@/components/cards/CardStyle";
import OttHeroSlider from "@/components/slider/OttHeroSlider";
import SectionSlider from "@/components/slider/SectionSlider";
import { data } from "@/lib/api";
import type { Home } from "@/lib/types";

export default async function HomePage() {
  const home = await data<Home>("home");

  return (
    <>
      <h1 className="visually-hidden">PactCinema: human-rights and festival films</h1>
      <OttHeroSlider films={home.featured} />
      <ContinueWatching />

      {home.editions.length > 0 && (
        <section className="section-padding">
          <div className="container-fluid">
            <div className="section-head">
              <h2 className="main-title">Festivals on PactCinema</h2>
              <Link className="iq-view-all" href="/festivals">
                All festivals
              </Link>
            </div>
            {home.editions.map((edition) => (
              <EditionRow key={edition.id} edition={edition} />
            ))}
          </div>
        </section>
      )}

      {home.free.length > 0 && (
        <SectionSlider title="Free to watch" link={{ href: "/films?access=free", name: "All free films" }}>
          {home.free.map((film) => (
            <CardStyle key={film.id} film={film} />
          ))}
        </SectionSlider>
      )}

      {home.collections.map((collection) => (
        <SectionSlider key={collection.slug} poster title={collection.name} intro={collection.intro} link={{ href: `/collections/${collection.slug}`, name: "Open the collection" }}>
          {collection.films.map((film) => (
            <CardStyle key={film.id} film={film} shape="poster" />
          ))}
        </SectionSlider>
      ))}

      {home.new.length > 0 && (
        <SectionSlider title="Recently added" link={{ href: "/films", name: "All films" }}>
          {home.new.map((film) => (
            <CardStyle key={film.id} film={film} />
          ))}
        </SectionSlider>
      )}

      {home.themes.length > 0 && (
        <section className="section-padding">
          <div className="container-fluid">
            <h2 className="main-title mb-3">What the films are about</h2>
            <ul className="theme-index">
              {home.themes.map((theme) => (
                <li key={theme.slug}>
                  <Link href={`/films?theme=${theme.slug}`}>{theme.name}</Link>
                  <span>{theme.description}</span>
                  <span className="count">{theme.films === 1 ? "1 film" : `${theme.films} films`}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
