import Link from "next/link";
import { Fragment } from "react";
import PlaysChart from "@/components/studio/PlaysChart";
import StudioHead from "@/components/studio/StudioHead";
import { data } from "@/lib/api";
import { money } from "@/lib/format";
import { may, studio } from "@/lib/studio";
import type { Overview } from "@/lib/studio-types";
import { FILM_STATE } from "@/lib/studio-words";

const WHERE = { approval: null, changes: { href: "/studio/films", name: "Open films" }, rights: { href: "/studio/films", name: "Open films" }, payout: { href: "/studio/money#accounts", name: "Add an account" } };
const ORDER = ["changes_requested", "draft", "in_review", "listed", "unlisted", "withdrawn"] as const;

export default async function StudioPage() {
  const { publisher } = await studio();
  const page = await data<Overview>(`studio/${publisher.id}`);
  const films = page.films as Partial<Record<keyof typeof FILM_STATE, number>>;
  const count = Object.values(films).reduce((sum, each) => sum + (each ?? 0), 0);
  const balances = Object.entries(page.balances ?? {});

  return (
    <>
      <StudioHead title={publisher.name} lead={page.publisher.status === "pending" ? "Your application is being read." : undefined}>
        {may.content(publisher) && (
          <Link className="btn btn-primary" href="/studio/films/new">
            Add a film
          </Link>
        )}
      </StudioHead>

      <div className="studio-split">
        <div>
          {count === 0 ? (
            <div className="pact-empty pt-0">
              <h2>Start with a film</h2>
              <p>Give it a title and we open a page for it. You can fill in the rest in any order and leave at any time. Nobody outside your team sees it until we have checked it together.</p>
              {publisher.type === "festival" && <p>Films first, then your edition: a programme is built from films in this studio.</p>}
            </div>
          ) : (
            <PlaysChart days={page.plays} />
          )}

          {balances.length > 0 && (
            <section>
              <div className="section-head">
                <h2 className="main-title">Your money</h2>
                <Link className="iq-view-all" href="/studio/money">
                  Open money
                </Link>
              </div>
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th scope="col">Currency</th>
                      <th scope="col" className="number">Ready to take out</th>
                      <th scope="col" className="number">On hold</th>
                      <th scope="col" className="number">Earned so far</th>
                    </tr>
                  </thead>
                  <tbody>
                    {balances.map(([currency, balance]) => (
                      <tr key={currency}>
                        <td>{currency}</td>
                        <td className="number text-white">{money(currency, balance.available)}</td>
                        <td className="number">{money(currency, balance.held)}</td>
                        <td className="number">{money(currency, balance.earned)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>

        <aside className="pact-note">
          <h2 className="h4">{page.attention.some((item) => item.kind !== "approval") ? "Needs you" : page.attention.length ? "With us now" : "Nothing needs you"}</h2>
          {page.publisher.review_note && <p className="note-facts">{page.publisher.review_note}</p>}
          {page.attention.length > 0 && (
            <ul className="note-list">
              {page.attention.map((item) => {
                const where = WHERE[item.kind];
                return (
                  <li key={item.kind}>
                    {item.text} {where && <Link href={where.href}>{where.name}</Link>}
                  </li>
                );
              })}
            </ul>
          )}
          {count > 0 && (
            <dl className="pact-facts mt-4">
              {ORDER.filter((state) => films[state]).map((state) => (
                <Fragment key={state}>
                  <dt>{FILM_STATE[state][0]}</dt>
                  <dd>{films[state] === 1 ? "1 film" : `${films[state]} films`}</dd>
                </Fragment>
              ))}
            </dl>
          )}
        </aside>
      </div>
    </>
  );
}
