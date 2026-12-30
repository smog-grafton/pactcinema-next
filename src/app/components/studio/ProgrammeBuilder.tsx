"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { useSession } from "@/ClientLayout";
import Alert from "@/components/Alert";
import State from "@/components/State";
import { useSend } from "@/components/form/useSend";
import type { Entry, FilmRow, Section, StudioEdition } from "@/lib/studio-types";
import { FILM_STATE } from "@/lib/studio-words";

type Props = { address: string; edition: StudioEdition; films: FilmRow[]; locked: boolean; onSaved: (edition: StudioEdition) => void };
type Draft = Section & { key: number };

const PREMIERES = ["World premiere", "International premiere", "African premiere", "National premiere", "Online premiere"];
let last = 0;
const keyed = (sections: Section[]): Draft[] => sections.map((section) => ({ ...section, key: ++last }));
const moved = <T,>(list: T[], from: number, to: number) => {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};

/** The running order: sections, and the films in each. Nothing is public until it is saved. */
export default function ProgrammeBuilder({ address, edition, films, locked, onSaved }: Props) {
  const { say } = useSession();
  const { busy, problem, send } = useSend();
  const [sections, setSections] = useState<Draft[]>(() => keyed(edition.sections));
  const [changed, setChanged] = useState(false);
  const list = useId();
  const used = new Set(sections.flatMap((section) => section.films.map((film) => film.id)));
  const free = films.filter((film) => !used.has(film.id) && film.state !== "withdrawn");

  useEffect(() => {
    if (!changed) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed]);

  const change = (next: Draft[]) => {
    setSections(next);
    setChanged(true);
  };
  const edit = (at: number, part: Partial<Section>) => change(sections.map((section, index) => (index === at ? { ...section, ...part } : section)));
  const editFilm = (at: number, film: number, part: Partial<Entry>) => edit(at, { films: sections[at].films.map((each, index) => (index === film ? { ...each, ...part } : each)) });

  function add(at: number, id: string) {
    const film = films.find((each) => each.id === Number(id));
    if (film) edit(at, { films: [...sections[at].films, { id: film.id, title: film.title, state: film.state, premiere: null, award: null, in_pass: true }] });
  }

  async function save() {
    const answer = await send<{ data: StudioEdition }>(address, "PUT", {
      sections: sections.map(({ name, intro, films: entries }) => ({ name, intro, films: entries.map(({ id, premiere, award, in_pass }) => ({ id, premiere, award, in_pass })) })),
    });
    if (!answer) return;
    onSaved(answer.data);
    setSections(keyed(answer.data.sections));
    setChanged(false);
    say("Programme saved.");
  }

  if (locked && !sections.length) return <p>The programme is empty.</p>;

  return (
    <form
      method="post"
      className="programme-builder"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      {!sections.length && <p>Add a section, for example “Opening night” or “Competition”, then choose its films.</p>}
      <datalist id={list}>
        {PREMIERES.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      {sections.map((section, at) => (
        <fieldset key={section.key} className="build-section" disabled={locked}>
          <legend className="visually-hidden">{section.name || `Section ${at + 1}`}</legend>
          <div className="build-head">
            <input className="form-control" aria-label="Section name" placeholder="Section name" required maxLength={120} value={section.name} onChange={(event) => edit(at, { name: event.target.value })} />
            {!locked && <Moves name={section.name || "section"} at={at} count={sections.length} move={(to) => change(moved(sections, at, to))} remove={() => change(sections.filter((_, index) => index !== at))} />}
          </div>
          <textarea className="form-control" aria-label="About this section" placeholder="A line about this section, if you want one" rows={1} maxLength={1000} value={section.intro ?? ""} onChange={(event) => edit(at, { intro: event.target.value || null })} />
          <ol>
            {section.films.map((film, index) => (
              <li key={film.id}>
                <div className="build-head">
                  <span>
                    <strong>{films.some((each) => each.id === film.id) ? <Link href={`/studio/films/${film.id}`}>{film.title}</Link> : film.title}</strong>
                    {film.state !== "listed" && <State of={FILM_STATE[film.state] ?? ["Not on the site", ""]} />}
                  </span>
                  {!locked && <Moves name={film.title} at={index} count={section.films.length} move={(to) => edit(at, { films: moved(section.films, index, to) })} remove={() => edit(at, { films: section.films.filter((_, each) => each !== index) })} />}
                </div>
                <div className="build-facts">
                  <input className="form-control form-control-sm" aria-label={`Premiere, ${film.title}`} placeholder="Premiere" list={list} maxLength={60} value={film.premiere ?? ""} onChange={(event) => editFilm(at, index, { premiere: event.target.value || null })} />
                  <input className="form-control form-control-sm" aria-label={`Award, ${film.title}`} placeholder="Award" maxLength={120} value={film.award ?? ""} onChange={(event) => editFilm(at, index, { award: event.target.value || null })} />
                  <label className="form-check mb-0">
                    <input type="checkbox" className="form-check-input" checked={film.in_pass} onChange={(event) => editFilm(at, index, { in_pass: event.target.checked })} />
                    <span>In the pass</span>
                  </label>
                </div>
              </li>
            ))}
          </ol>
          {!locked && free.length > 0 && (
            <select className="form-select" aria-label={`Add a film to ${section.name || "this section"}`} value="" onChange={(event) => add(at, event.target.value)}>
              <option value="">Add a film</option>
              {free.map((film) => (
                <option key={film.id} value={film.id}>
                  {film.title}
                </option>
              ))}
            </select>
          )}
        </fieldset>
      ))}
      {!locked && !films.length && (
        <p>
          A programme is made of films in this studio. <Link href="/studio/films/new">Add a film</Link> first.
        </p>
      )}
      {!locked && (
        <div className="studio-save">
          <button type="button" className="btn btn-outline-light" onClick={() => change([...sections, { key: ++last, name: "", intro: null, films: [] }])}>
            Add a section
          </button>
          <button className="btn btn-primary" aria-disabled={busy || !changed}>
            Save programme
          </button>
          {changed && <span className="text-quiet">You have changes that are not saved.</span>}
          {problem && (
            <Alert kind="bad" live>
              {problem}
            </Alert>
          )}
        </div>
      )}
    </form>
  );
}

function Moves({ name, at, count, move, remove }: { name: string; at: number; count: number; move: (to: number) => void; remove: () => void }) {
  return (
    <span className="moves">
      <button type="button" className="header-icon" disabled={at === 0} aria-label={`Move ${name} up`} onClick={() => move(at - 1)}>
        <i className="ph ph-arrow-up" aria-hidden="true" />
      </button>
      <button type="button" className="header-icon" disabled={at === count - 1} aria-label={`Move ${name} down`} onClick={() => move(at + 1)}>
        <i className="ph ph-arrow-down" aria-hidden="true" />
      </button>
      <button type="button" className="header-icon" aria-label={`Take ${name} out`} onClick={remove}>
        <i className="ph ph-x" aria-hidden="true" />
      </button>
    </span>
  );
}
