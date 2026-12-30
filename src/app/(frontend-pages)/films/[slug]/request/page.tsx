import type { Metadata } from "next";
import Link from "next/link";
import BreadcrumbWidget from "@/components/BreadcrumbWidget";
import RequestForm from "@/components/request/RequestForm";
import { me, read } from "@/lib/api";
import type { FilmDetail, Place } from "@/lib/types";

export const metadata: Metadata = { title: "Request a screening", robots: { index: false } };

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ for?: string }> };

export default async function RequestPage({ params, searchParams }: Props) {
  const slug = (await params).slug;
  const [{ data: film }, places, user] = await Promise.all([read<{ data: FilmDetail }>(`films/${encodeURIComponent(slug)}`), read<{ data: Place[] }>("countries"), me()]);
  const allowed = film.offers.filter((offer) => offer.type === "education" || offer.type === "screening").map((offer) => offer.type as "education" | "screening");
  const wanted = (await searchParams).for;

  return (
    <>
      <BreadcrumbWidget
        title={`Show ${film.title}`}
        lead="Tell us about your audience. We check the rights for your place and date, then reply with terms and a price. Sending this costs nothing and books nothing."
        back={{ href: `/films/${film.slug}`, name: film.title }}
      />
      <div className="container-fluid">
        {allowed.length ? (
          <RequestForm film={film} allowed={allowed} wanted={allowed.find((type) => type === wanted) ?? allowed[0]} countries={places.data} user={user} />
        ) : (
          <div className="pact-empty mt-0 pt-0">
            <h2>This film cannot be shown to groups where you are</h2>
            <p>Its agreements do not cover it. Another film may fit your audience.</p>
            <Link className="btn btn-outline-light" href="/films">
              See all films
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
