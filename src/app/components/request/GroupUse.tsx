import Link from "next/link";
import BreadcrumbWidget from "@/components/BreadcrumbWidget";
import CardStyle from "@/components/cards/CardStyle";
import { read } from "@/lib/api";
import type { Film, Page } from "@/lib/types";

type Props = { title: string; lead: string; steps: [string, string][]; children?: React.ReactNode };

/** Showing a film to a group, for halls and for classrooms. The steps are a real order of events, so they are numbered. */
export default async function GroupUse({ title, lead, steps, children }: Props) {
  const films = await read<Page<Film>>("films?per_page=8");
  return (
    <>
      <BreadcrumbWidget title={title} lead={lead} />
      <div className="container-fluid">
        <ol className="pact-steps">
          {steps.map(([name, about]) => (
            <li key={name}>
              <h2>{name}</h2>
              <p>{about}</p>
            </li>
          ))}
        </ol>
        {children}
        <div className="section-head mt-5">
          <h2 className="main-title">Start with a film</h2>
          <Link className="iq-view-all" href="/films">
            All films
          </Link>
        </div>
        <div className="card-style-grid">
          {films.data.map((film) => (
            <CardStyle key={film.id} film={film} />
          ))}
        </div>
      </div>
    </>
  );
}
