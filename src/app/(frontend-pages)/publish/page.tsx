import type { Metadata } from "next";
import Link from "next/link";
import BreadcrumbWidget from "@/components/BreadcrumbWidget";
import MoneySplit from "@/components/MoneySplit";
import { config, me } from "@/lib/api";
import { joined, money } from "@/lib/format";

export const metadata: Metadata = { title: "Publish with us", description: "Open your festival programme or release your film online, on terms you set, with every sale and payout in view.", alternates: { canonical: "/publish" } };

const STEPS: [string, string][] = [
  ["Apply", "Tell us who you are and what you want to show. We read every application and reply by email."],
  ["Add your films", "Upload the film, stills, subtitles and captions. State which rights you hold, for which countries and dates."],
  ["Build the programme", "Festivals set an edition with dates, sections and an optional pass. Filmmakers choose free, rental, class use or screenings."],
  ["We check it", "Our team checks rights, safety and picture before anything opens. You see each question in your studio."],
  ["Follow the money", "Every sale appears with its split. After the holding time you ask for a payout to your bank or phone."],
];

export default async function PublishPage() {
  const [site, user] = await Promise.all([config(), me()]);
  const { terms } = site;
  const minimum = joined(Object.entries(terms.minimum_payout).map(([currency, amount]) => money(currency, amount)));
  const mine = user?.publishers.length ? { href: "/studio", name: "Open your studio" } : { href: "/studio/apply", name: "Apply to publish" };

  return (
    <>
      <BreadcrumbWidget title="Open your programme to people who cannot travel to it" lead="PactCinema is for film festivals, filmmakers and collectives with human-rights and independent films. You keep your rights. We sell only what you agreed to, only where you agreed to it.">
        <div className="d-flex flex-wrap gap-3 mt-4">
          <Link className="btn btn-primary" href={mine.href}>
            {mine.name}
          </Link>
          <a className="btn btn-outline-light" href="#money">
            How the money is shared
          </a>
        </div>
      </BreadcrumbWidget>

      <div className="container-fluid">
        <section className="section-padding">
          <h2 className="main-title mb-4">How it works</h2>
          <ol className="pact-steps">
            {STEPS.map(([name, about]) => (
              <li key={name}>
                <h3>{name}</h3>
                <p>{about}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="section-padding" id="money" style={{ scrollMarginTop: "5rem" }}>
          <div className="publish-money">
            <div>
              <h2 className="main-title">How the money is shared</h2>
              <p className="measure mt-3">
                Joining is free and there is no yearly fee. We take a share only when something is sold. First the cost of taking the payment and streaming the film comes off, at {terms.cost_percent}% of the price. You receive {terms.publisher_share}% of what is left.
              </p>
              <p className="measure">These are our starting terms. Your agreement can set different ones, and the agreement always wins.</p>
              <dl className="pact-facts mt-4">
                <dt>When you are paid</dt>
                <dd>{terms.hold_days} days after each sale, when refunds are no longer likely. You choose when to ask for it.</dd>
                {minimum && (
                  <>
                    <dt>Smallest payout</dt>
                    <dd>{minimum}</dd>
                  </>
                )}
                <dt>If a sale is refunded</dt>
                <dd>Your share of that sale is taken back from your balance. It is shown on your statement.</dd>
              </dl>
            </div>
            <MoneySplit share={terms.publisher_share} cost={terms.cost_percent} />
          </div>
        </section>

        <section className="section-padding">
          <h2 className="main-title mb-4">What you can earn from</h2>
          <ul className="theme-index">
            {[
              ["Rentals", "One film, one household, for a set number of hours. You set the price in each currency."],
              ["Festival passes", "One price for the films you choose in an edition, for as long as the edition is open."],
              ["Class use", "Schools and universities ask first. We agree a price with you, then quote them."],
              ["Screenings", "Halls, cinemas and other festivals ask for a date. You see every request."],
              ["Free with funding", "A partner pays so that anyone can watch. The partner is named beside the film."],
            ].map(([name, about]) => (
              <li key={name}>
                <span className="fs-5 text-white" style={{ fontFamily: "var(--bs-heading-font-family)" }}>
                  {name}
                </span>
                <span>{about}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="section-padding">
          <div className="row g-5">
            <div className="col-lg-6">
              <h2 className="main-title">What we ask of you</h2>
              <ul className="measure mt-3 ps-3">
                <li>You hold the rights you give us, or have written permission from whoever does.</li>
                <li>People shown in the film agreed to it, and you told us about anyone who could be put at risk.</li>
                <li>You tell us at once if a film has to come down.</li>
              </ul>
            </div>
            <div className="col-lg-6">
              <h2 className="main-title">What we promise you</h2>
              <ul className="measure mt-3 ps-3">
                <li>Nothing opens outside the countries, dates and uses in your agreement.</li>
                <li>Names you ask us to withhold do not appear anywhere on the site, including in search.</li>
                <li>A film you withdraw for safety stops playing at once, for everyone.</li>
              </ul>
            </div>
          </div>
          <Link className="btn btn-primary mt-4" href={mine.href}>
            {mine.name}
          </Link>
        </section>
      </div>
    </>
  );
}
