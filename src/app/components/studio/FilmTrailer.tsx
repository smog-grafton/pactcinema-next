"use client";

import { useState, type FormEvent } from "react";
import { Modal } from "react-bootstrap";
import { useSession } from "@/ClientLayout";
import Confirm from "@/components/Confirm";
import State from "@/components/State";
import { Input, Send } from "@/components/form/Field";
import { useSend, values } from "@/components/form/useSend";
import WatchModal, { trailerShowing } from "@/components/player/WatchModal";
import type { StudioFilm } from "@/lib/studio-types";
import type { Part } from "./FilmEditor";
import Uploader from "./Uploader";

export default function FilmTrailer({ film, setFilm, address, locked }: Part) {
  const { say } = useSession();
  const { busy, problem, errors, send } = useSend();
  const [watching, setWatching] = useState(false);
  const [linking, setLinking] = useState(false);
  const { trailer } = film;

  async function link(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const answer = await send<{ data: StudioFilm }>(address, "PATCH", values(event.currentTarget));
    if (!answer) return;
    setFilm(answer.data);
    setLinking(false);
    say("Trailer link saved.");
  }

  async function remove() {
    const answer = await send<{ data: StudioFilm }>(`${address}/trailer`, "DELETE");
    if (!answer) return;
    setFilm(answer.data);
    say("Trailer removed.");
  }

  return (
    <section id="trailer">
      <h2 className="main-title">Trailer</h2>
      {!trailer && <p>{locked ? "This film has no trailer." : "A trailer is optional. It is open to everyone, so keep anything out of it that could put someone at risk."}</p>}
      {trailer && (
        <ul className="cut-list">
          <li>
            <div className="cut-head">
              <strong>{trailer.path ? "Uploaded trailer" : trailer.kind === "youtube" ? "Trailer on YouTube" : trailer.kind === "vimeo" ? "Trailer on Vimeo" : "Linked trailer"}</strong>
              <State of={trailer.approved ? ["Approved", "is-good"] : ["We check it before it appears", ""]} />
            </div>
            {trailer.url && <p className="text-break">{trailer.url}</p>}
            <div className="cut-actions">
              <button type="button" className="btn btn-link p-0" onClick={() => setWatching(true)}>
                Watch it
              </button>
              {!locked && (
                <Confirm ask="Remove this trailer?" yes="Remove" busy={busy} onYes={remove}>
                  Remove the trailer
                </Confirm>
              )}
            </div>
          </li>
        </ul>
      )}
      {!locked && !trailer && (
        <>
          <Uploader address={address} purpose="trailer" onSaved={setFilm} />
          <p className="mt-3 mb-0">
            Is it on YouTube or Vimeo already?{" "}
            <button type="button" className="btn btn-link p-0 align-baseline" onClick={() => setLinking(true)}>
              Link to it
            </button>
          </p>
        </>
      )}
      {problem && !linking && (
        <p className="invalid-feedback" role="alert">
          {problem}
        </p>
      )}

      {trailer && <WatchModal show={watching} title={`${film.title}: trailer`} showing={trailerShowing(trailer)} onClose={() => setWatching(false)} />}
      <Modal show={linking} onHide={() => setLinking(false)} centered aria-label="Link to a trailer">
        <Modal.Header closeButton closeVariant="white">
          <Modal.Title as="h2">Link to a trailer</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <form method="post" className="pact-form" onSubmit={link}>
            <Input label="Address" name="trailer_url" type="url" required maxLength={500} placeholder="https://" help="A page on YouTube or Vimeo, or a direct address of an MP4 file." error={errors.trailer_url} />
            {problem && !errors.trailer_url && (
              <p className="invalid-feedback m-0" role="alert">
                {problem}
              </p>
            )}
            <div>
              <Send busy={busy}>Save link</Send>
            </div>
          </form>
        </Modal.Body>
      </Modal>
    </section>
  );
}
