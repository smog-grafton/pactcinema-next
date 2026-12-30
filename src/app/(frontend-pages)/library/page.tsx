import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import BreadcrumbWidget from "@/components/BreadcrumbWidget";
import CardStyle from "@/components/cards/CardStyle";
import ContinueWatching from "@/components/ContinueWatching";
import LibraryRental, { type LibraryItem } from "@/components/account/LibraryRental";
import { REQUEST_STATE, type ScreeningRequest } from "@/components/request/RequestStatus";
import { data, me, read } from "@/lib/api";
import { day } from "@/lib/format";
import type { Film, Page, Payment } from "@/lib/types";

export const metadata: Metadata = { title: "Library", robots: { index: false } };

type Pass = { id: number; festival: string; edition: string; url: string | null; state: string; starts_at: string | null; ends_at: string | null };

export default async function LibraryPage() {
  if (!(await me())) redirect("/login?next=/library");
  const [library, saved, requests, payments] = await Promise.all([data<{ rentals: LibraryItem[]; passes: Pass[] }>("me/library"), data<Film[]>("me/saved"), data<ScreeningRequest[]>("screening-requests"), read<Page<Payment>>("payments")]);
  const waiting = payments.data.filter((payment) => ["pending", "processing"].includes(payment.status));
  const current = library.rentals.filter((item) => ["ready", "started", "unavailable"].includes(item.state));
  const earlier = library.rentals.filter((item) => !current.includes(item));
  const nothing = !library.rentals.length && !library.passes.length && !saved.length && !requests.length && !waiting.length;

  return (
    <>
      <BreadcrumbWidget title="Library" lead="Your rentals, passes, saved films and screening requests." />
      <ContinueWatching />
      <div className="container-fluid library">
        {nothing && (
          <div className="pact-empty">
            <h2>Nothing here yet</h2>
            <p>Films you rent or save, and festival passes you buy, are kept here. Free films play straight away and are not recorded.</p>
            <Link className="btn btn-primary" href="/films">
              See the films
            </Link>
          </div>
        )}
        {waiting.length > 0 && (
          <section>
            <h2 className="main-title">Waiting for payment</h2>
            <ul className="theme-index mt-3">
              {waiting.map((payment) => (
                <li key={payment.reference}>
                  <Link href={`/payment/callback?ref=${payment.reference}`}>{payment.title}</Link>
                  <span>
                    {payment.amount}, {day(payment.created_at)}
                  </span>
                  <span className="pact-state is-wait">{payment.manual ? (payment.manual.receipt_sent ? "Checking your receipt" : "Send your receipt") : "Not confirmed yet"}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
        {current.length > 0 && (
          <section>
            <h2 className="main-title">Rented</h2>
            <ul className="library-list">
              {current.map((item) => (
                <LibraryRental key={item.id} item={item} />
              ))}
            </ul>
          </section>
        )}
        {library.passes.length > 0 && (
          <section>
            <h2 className="main-title">Festival passes</h2>
            <ul className="theme-index mt-3">
              {library.passes.map((pass) => (
                <li key={pass.id}>
                  {pass.url ? <Link href={`${pass.url}#programme`}>{pass.festival}</Link> : <span>{pass.festival}</span>}
                  <span>
                    {pass.edition}.{" "}
                    {{ open: `Open until ${day(pass.ends_at)}`, upcoming: `Opens ${day(pass.starts_at)}`, revoked: "This pass was cancelled" }[pass.state] ?? `Ended ${day(pass.ends_at)}`}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
        {requests.length > 0 && (
          <section>
            <h2 className="main-title">Screening requests</h2>
            <ul className="theme-index mt-3">
              {requests.map((request) => (
                <li key={request.id}>
                  <Link href={`/requests/${request.reference}`}>{request.film.title}</Link>
                  <span>
                    {day(request.starts_on)}, {request.where}
                  </span>
                  <span className={`pact-state ${REQUEST_STATE[request.status]?.tone ?? ""}`}>{REQUEST_STATE[request.status]?.name}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
        {saved.length > 0 && (
          <section>
            <h2 className="main-title mb-4">Saved</h2>
            <div className="card-style-grid">
              {saved.map((film) => (
                <CardStyle key={film.id} film={film} />
              ))}
            </div>
          </section>
        )}
        {earlier.length > 0 && (
          <section>
            <h2 className="main-title">Earlier rentals</h2>
            <ul className="library-list">
              {earlier.map((item) => (
                <LibraryRental key={item.id} item={item} />
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
