"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useSession } from "@/ClientLayout";
import CheckoutModal from "@/components/checkout/CheckoutModal";
import When from "@/components/When";
import { day, localPrice, money, openTo } from "@/lib/format";
import type { FilmDetail, Offer, OfferType } from "@/lib/types";

const find = (film: FilmDetail, type: OfferType) => film.offers.find((offer) => offer.type === type);

function RentButton({ film, offer }: { film: FilmDetail; offer: Offer }) {
  const { me, country, signInAddress } = useSession();
  const router = useRouter();
  const path = usePathname();
  const asked = useSearchParams().get("rent") === "1";
  const [show, setShow] = useState(false);

  // Coming back from signing in, carry on where they stopped.
  useEffect(() => {
    if (asked && me) {
      setShow(true);
      router.replace(path, { scroll: false });
    }
  }, [asked, me, path, router]);

  return (
    <>
      <button type="button" className="btn btn-primary" onClick={() => (me ? setShow(true) : router.push(signInAddress(`${path}?rent=1`)))}>
        Rent for {localPrice(offer.prices, country)}
      </button>
      <CheckoutModal
        show={show}
        onHide={() => setShow(false)}
        purpose="rental"
        id={film.id}
        returnPath={path}
        done={{ text: `${film.title} is in your library. Your ${offer.hours} hours start when you press play.`, label: "Go to the film", href: `/watch/${film.slug}` }}
      />
    </>
  );
}

/** The one thing this person can do next. Group enquiries come later on the page. */
export function FilmAction({ film }: { film: FilmDetail }) {
  const { viewer } = film;
  const rental = find(film, "rental");
  const pass = find(film, "pass");
  const soon = film.offers.find((offer) => ["free", "rental"].includes(offer.type) && offer.state === "upcoming");
  const group = find(film, "screening") ?? find(film, "education");

  if (viewer.can_watch) {
    const free = viewer.via === "free";
    return (
      <div className="note-actions">
        <Link className="btn btn-primary" href={`/watch/${film.slug}`}>
          <i className="ph-fill ph-play" aria-hidden="true" /> {free ? "Watch free" : "Watch now"}
        </Link>
        {viewer.rental?.until && (
          <span className="note-price">
            {viewer.rental.started ? "Yours until " : "Rented. Press play by "}
            <When iso={viewer.rental.until} />
          </span>
        )}
        {viewer.via === "pass" && <span className="note-price">Included in your festival pass</span>}
        {free && find(film, "free")?.funded_by && <span className="note-price">Free thanks to {find(film, "free")!.funded_by}</span>}
      </div>
    );
  }

  if (rental?.state === "available")
    return (
      <div className="note-actions">
        <Suspense>
          <RentButton film={film} offer={rental} />
        </Suspense>
        <span className="note-price">{rental.hours} hours from when you press play</span>
      </div>
    );

  if (pass)
    return (
      <div className="note-actions">
        <Link className="btn btn-primary" href={pass.url!}>
          Watch with a festival pass
        </Link>
        <span className="note-price">Part of {pass.festival}</span>
      </div>
    );

  if (soon?.opens_at)
    return (
      <div className="note-actions">
        <strong>Opens here on {day(soon.opens_at)}</strong>
      </div>
    );

  return (
    <div className="note-actions">
      {viewer.message && <p className="mb-0">{viewer.message.replace(/\.$/, "")}{group ? ". You can still request a screening." : "."}</p>}
      {group && (
        <Link className="btn btn-primary" href={`/films/${film.slug}/request?for=${group.type}`}>
          {group.type === "education" ? "Ask about class use" : "Request a screening"}
        </Link>
      )}
    </div>
  );
}

const otherPrices = (offer: Offer, shown: string | null) =>
  Object.entries(offer.prices ?? {})
    .map(([currency, amount]) => money(currency, amount))
    .filter((price) => price !== shown)
    .join(", ");

/** Every permitted use, with its place, price and end date in plain words. */
export function FilmWays({ film }: { film: FilmDetail }) {
  const { country } = useSession();
  const until = (offer: Offer) => (offer.closes_at ? ` until ${day(offer.closes_at)}` : "");
  if (!film.offers.length) return null;

  return (
    <section>
      <h2>Ways to use this film</h2>
      <ul className="film-ways">
        {film.offers.map((offer, index) => (
          <li key={index}>
            {offer.type === "free" && (
              <>
                <h3>Watch free</h3>
                <p>
                  {offer.state === "available" ? `${openTo(offer.territory)}${until(offer)}.` : `Opens ${day(offer.opens_at)}. ${openTo(offer.territory)}.`}
                </p>
              </>
            )}
            {offer.type === "rental" && (
              <>
                <h3>Rent at home{offer.state === "available" && `, ${localPrice(offer.prices, country)}`}</h3>
                <p>
                  {offer.state === "available"
                    ? `${offer.hours} hours from when you press play. ${openTo(offer.territory)}${until(offer)}.`
                    : offer.state === "upcoming"
                      ? `Opens ${day(offer.opens_at)}. ${openTo(offer.territory)}.`
                      : "Online viewing has ended."}
                </p>
                {offer.state === "available" && Object.keys(offer.prices ?? {}).length > 1 && <p className="text-quiet">Or {otherPrices(offer, localPrice(offer.prices, country))}.</p>}
              </>
            )}
            {offer.type === "pass" && (
              <>
                <h3>With the {offer.festival} pass, {localPrice(offer.prices, country)}</h3>
                <p>
                  {offer.edition}, {offer.state === "available" ? `on now until ${day(offer.closes_at)}` : `opens ${day(offer.opens_at)}`}.
                </p>
                <Link className="btn btn-outline-light btn-sm" href={offer.url!}>
                  See the programme
                </Link>
              </>
            )}
            {offer.type === "education" && (
              <>
                <h3>Show it to a class</h3>
                <p>For schools, universities and training. We reply with terms and a price. {openTo(offer.territory)}.</p>
                <Link className="btn btn-outline-light btn-sm" href={`/films/${film.slug}/request?for=education`}>
                  Ask about class use
                </Link>
              </>
            )}
            {offer.type === "screening" && (
              <>
                <h3>Show it to an audience</h3>
                <p>For community halls, cinemas, festivals and organisations. We reply with terms and a price. {openTo(offer.territory)}.</p>
                <Link className="btn btn-outline-light btn-sm" href={`/films/${film.slug}/request?for=screening`}>
                  Request a screening
                </Link>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
