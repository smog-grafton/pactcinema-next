import type { Metadata } from "next";
import BreadcrumbWidget from "@/components/BreadcrumbWidget";
import CardStyle from "@/components/cards/CardStyle";
import Link from "next/link";
import { data } from "@/lib/api";
import type { Film } from "@/lib/types";

type Publisher = { name: string; slug: string; type: string; bio: string | null; website: string | null; logo: string | null; country: string | null; festivals: { name: string; slug: string; tagline: string | null; poster: string | null }[]; films: Film[] };
type Props = { params: Promise<{ slug: string }> };
const find = async ({ params }: Props) => data<Publisher>(`publishers/${encodeURIComponent((await params).slug)}`);

export async function generateMetadata(props: Props): Promise<Metadata> {
  const publisher = await find(props);
  return { title: publisher.name, description: publisher.bio ?? undefined, alternates: { canonical: `/publishers/${publisher.slug}` } };
}

export default async function PublisherPage(props: Props) {
  const publisher = await find(props);
  return (
    <>
      <BreadcrumbWidget title={publisher.name} lead={publisher.bio}>
        <p className="text-quiet mt-3 mb-0">
          {publisher.country}
          {publisher.website && (
            <>
              {publisher.country && ". "}
              <a className="iq-view-all" href={publisher.website} rel="noopener noreferrer" target="_blank">
                Website
              </a>
            </>
          )}
        </p>
      </BreadcrumbWidget>
      <div className="container-fluid">
        {publisher.festivals.length > 0 && (
          <section className="mb-5">
            <h2 className="main-title mb-3">Festivals</h2>
            <ul className="theme-index">
              {publisher.festivals.map((festival) => (
                <li key={festival.slug}>
                  <Link href={`/festivals/${festival.slug}`}>{festival.name}</Link>
                  <span>{festival.tagline}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
        {publisher.films.length > 0 && (
          <section>
            <h2 className="main-title mb-4">Films</h2>
            <div className="card-style-grid">
              {publisher.films.map((film) => (
                <CardStyle key={film.id} film={film} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
