"use client";

import Link from "next/link";
import { useState } from "react";
import { useSession } from "@/ClientLayout";
import State from "@/components/State";
import { useSend } from "@/components/form/useSend";
import { span } from "@/lib/format";
import type { FilmRow, StudioEdition } from "@/lib/studio-types";
import { WINDOW } from "@/lib/studio-words";
import type { Membership } from "@/lib/types";
import EditionForm, { editionBody } from "./EditionForm";
import ProgrammeBuilder from "./ProgrammeBuilder";
import StudioHead from "./StudioHead";

type Props = { initial: StudioEdition; publisher: Membership; edits: boolean; films: FilmRow[]; currencies: string[] };

export default function EditionEditor({ initial, publisher, edits, films, currencies }: Props) {
  const { say } = useSession();
  const [edition, setEdition] = useState(initial);
  const { busy, problem, send } = useSend();
  const address = `studio/${publisher.id}/editions/${edition.id}`;
  const programmed = edition.sections.flatMap((section) => section.films);
  const hidden = programmed.filter((film) => film.state !== "listed").length;
  const approved = publisher.status === "approved";

  async function show(published: boolean) {
    const answer = await send<{ data: StudioEdition }>(address, "PATCH", { ...editionBody(edition), published });
    if (!answer) return;
    setEdition(answer.data);
    say(published ? "The edition is on the site." : "The edition is hidden.");
  }

  return (
    <>
      <StudioHead title={edition.name} back={{ href: `/studio/festivals/${edition.festival.id}`, name: edition.festival.name }} lead={edition.starts_at || edition.ends_at ? `${span(edition.starts_at, edition.ends_at)}. ${WINDOW[edition.state] ?? ""}.` : "No dates yet."} />
      <div className="studio-split is-form">
        <div>
          <section id="programme">
            <h2 className="main-title">Programme</h2>
            <ProgrammeBuilder key={edition.id} address={`${address}/programme`} edition={edition} films={films} locked={!edits} onSaved={setEdition} />
          </section>
          <section id="about">
            <h2 className="main-title">Details, dates and pass</h2>
            <EditionForm address={address} edition={edition} currencies={currencies} locked={!edits} onSaved={setEdition} />
          </section>
        </div>
        <aside className="pact-note film-note" aria-label="Where this edition stands">
          <State of={edition.published ? ["On the site", "is-good"] : ["Hidden", ""]} />
          <p className="mt-2 mb-0">{edition.published ? "Everyone can see the edition and its programme." : "Only your team can see this edition."}</p>
          <dl className="pact-facts mt-3">
            <dt>Films</dt>
            <dd>{programmed.length}</dd>
            <dt>Passes sold</dt>
            <dd>{edition.passes_sold}</dd>
          </dl>
          {hidden > 0 && <p className="note-facts mb-0">{hidden === 1 ? "1 film in it is not on the site yet, so visitors do not see it." : `${hidden} films in it are not on the site yet, so visitors do not see them.`}</p>}
          {edits && !edition.published && !approved && <p className="note-facts mb-0">You can open it once your publisher account is approved.</p>}
          <div className="note-actions">
            {edits && !edition.published && approved && (
              <button type="button" className="btn btn-primary" aria-disabled={busy} onClick={() => show(true)}>
                Put it on the site
              </button>
            )}
            {edition.published && (
              <Link className="btn btn-outline-light" href={`/festivals/${edition.festival.slug}/${edition.slug}`}>
                See its page
              </Link>
            )}
            {edits && edition.published && edition.passes_sold === 0 && (
              <button type="button" className="btn btn-link p-0" aria-disabled={busy} onClick={() => show(false)}>
                Hide it
              </button>
            )}
          </div>
          {problem && (
            <p className="invalid-feedback mb-0" role="alert">
              {problem}
            </p>
          )}
        </aside>
      </div>
    </>
  );
}
