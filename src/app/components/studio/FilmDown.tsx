"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useSession } from "@/ClientLayout";
import Alert from "@/components/Alert";
import Confirm from "@/components/Confirm";
import { Send, Text } from "@/components/form/Field";
import { useSend, values } from "@/components/form/useSend";
import type { StudioFilm } from "@/lib/studio-types";
import type { Part } from "./FilmEditor";

/** Leaving the site: at once for safety, or for good while it is still a draft. */
export default function FilmDown({ film, setFilm, address, edits }: Part) {
  const { say } = useSession();
  const router = useRouter();
  const { busy, problem, errors, send } = useSend();
  const [open, setOpen] = useState(false);
  if (!edits || film.state === "withdrawn") return null;

  async function takeDown(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const answer = await send<{ data: StudioFilm }>(`${address}/withdraw`, "POST", values(event.currentTarget));
    if (!answer) return;
    setFilm(answer.data);
    say(`${film.title} is down.`);
    window.scrollTo({ top: 0 });
  }

  async function remove() {
    if (!(await send(address, "DELETE"))) return;
    say(`${film.title} deleted.`);
    router.push("/studio/films");
    router.refresh();
  }

  if (film.state === "draft")
    return (
      <section id="down">
        <h2 className="main-title">Delete this draft</h2>
        <p className="measure">It leaves your studio, and you cannot bring it back yourself.</p>
        <Confirm className="btn btn-outline-light" ask={`Delete ${film.title}?`} yes="Delete draft" busy={busy} onYes={remove}>
          Delete draft
        </Confirm>
        {problem && (
          <p className="invalid-feedback" role="alert">
            {problem}
          </p>
        )}
      </section>
    );

  return (
    <section id="down">
      <h2 className="main-title">Take the film down</h2>
      <p className="measure">Use this when someone could be harmed. The page, search results, sales and playback stop at once, for everyone, including people who paid. We decide on refunds with you afterwards.</p>
      {open ? (
        <form method="post" className="pact-form" onSubmit={takeDown}>
          <Text label="What happened" name="reason" rows={3} minLength={5} maxLength={2000} help="Only our safety team reads this. It is not sent by email." error={errors.reason} autoFocus />
          {problem && !errors.reason && (
            <Alert kind="bad" live>
              {problem}
            </Alert>
          )}
          <div className="d-flex flex-wrap gap-3">
            <Send busy={busy} className="btn-danger">
              Take it down now
            </Send>
            <button type="button" className="btn btn-outline-light" onClick={() => setOpen(false)}>
              Leave it up
            </button>
          </div>
        </form>
      ) : (
        <button type="button" className="btn btn-outline-light" onClick={() => setOpen(true)}>
          Take the film down
        </button>
      )}
    </section>
  );
}
