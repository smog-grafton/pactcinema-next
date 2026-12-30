"use client";

import Link from "next/link";
import { useSession } from "@/ClientLayout";
import State from "@/components/State";
import { Send } from "@/components/form/Field";
import { useSend } from "@/components/form/useSend";
import type { FilmState, StudioFilm } from "@/lib/studio-types";
import { FILM_STATE } from "@/lib/studio-words";
import type { Part } from "./FilmEditor";

const ABOUT: Record<FilmState, string> = {
  draft: "Only your team can see this film.",
  in_review: "We are checking the rights, the picture and anyone's safety. The details stay as they are until we reply by email.",
  changes_requested: "We read it and asked for a change. Make it below, then send the film again.",
  listed: "The film has its page on the site. To change its details, write to us. You can still pause an offer or take the film down.",
  unlisted: "The film is not on the site now. Check the details, then send it to us again.",
  withdrawn: "Nobody can find, buy or play this film. Write to us when it is safe to bring it back.",
};

/** What each open point is about, so the checklist can lead there. */
const WHERE: [RegExp, string][] = [
  [/still/i, "#pictures"],
  [/upload|episode/i, "#video"],
  [/terms/i, "#terms"],
  [/./, "#details"],
];

export default function FilmNote({ film, setFilm, address, edits, approved }: Part & { approved: boolean }) {
  const { say } = useSession();
  const { busy, problem, send } = useSend();
  const open = film.editable && edits;
  const ready = film.missing.length === 0;

  async function submit() {
    const answer = await send<{ data: StudioFilm }>(`${address}/submit`, "POST");
    if (answer) {
      setFilm(answer.data);
      say("Sent for checking.");
    }
  }

  return (
    <aside className="pact-note film-note" aria-label="Where this film stands">
      <State of={FILM_STATE[film.state]} />
      <p className="mt-2 mb-0">{ABOUT[film.state]}</p>
      {film.review_note && (film.state === "changes_requested" || film.state === "unlisted") && <blockquote>{film.review_note}</blockquote>}

      {open && !ready && (
        <>
          <h2 className="h5 mt-4">Still to do</h2>
          <ul className="note-list">
            {film.missing.map((item) => (
              <li key={item}>
                <a href={WHERE.find(([about]) => about.test(item))![1]}>{item.replace(/\.$/, "")}</a>
              </li>
            ))}
          </ul>
        </>
      )}
      {open && ready && approved && (
        <div className="note-actions">
          <form
            method="post"
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            <Send busy={busy}>Send for checking</Send>
          </form>
        </div>
      )}
      {open && ready && !approved && <p className="mt-3 mb-0">Everything is here. You can send it once your publisher account is approved.</p>}
      {problem && (
        <p className="invalid-feedback mb-0" role="alert">
          {problem}
        </p>
      )}
      {film.state === "listed" && (
        <div className="note-actions">
          <Link className="btn btn-outline-light" href={`/films/${film.slug}`}>
            See its page
          </Link>
        </div>
      )}
    </aside>
  );
}
