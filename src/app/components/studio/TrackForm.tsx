"use client";

import { useState, type FormEvent } from "react";
import { Modal } from "react-bootstrap";
import { useSession } from "@/ClientLayout";
import { Input, Select, Send } from "@/components/form/Field";
import { useSend } from "@/components/form/useSend";
import type { StudioFilm } from "@/lib/studio-types";
import type { Place } from "@/lib/types";

export default function TrackForm({ address, cut, languages, onSaved }: { address: string; cut: string; languages: Place[]; onSaved: (film: StudioFilm) => void }) {
  const { say } = useSession();
  const { busy, problem, errors, send } = useSend();
  const [open, setOpen] = useState(false);

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const answer = await send<{ data: StudioFilm }>(address, "POST", new FormData(event.currentTarget));
    if (!answer) return;
    onSaved(answer.data);
    setOpen(false);
    say("Subtitles saved.");
  }

  return (
    <>
      <button type="button" className="btn btn-link p-0" onClick={() => setOpen(true)}>
        Add subtitles or captions
      </button>
      <Modal show={open} onHide={() => setOpen(false)} centered aria-label="Add subtitles or captions">
        <Modal.Header closeButton closeVariant="white">
          <Modal.Title as="h2">Add subtitles or captions</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <form method="post" className="pact-form" onSubmit={add}>
            <p className="m-0">For {cut}.</p>
            <Select label="What it is" name="kind" error={errors.kind} help="Captions also describe sounds, for people who cannot hear them.">
              <option value="subtitles">Subtitles</option>
              <option value="captions">Captions</option>
            </Select>
            <Select label="Language" name="language" error={errors.language}>
              {languages.map((language) => (
                <option key={language.code} value={language.code}>
                  {language.name}
                </option>
              ))}
            </Select>
            <Input label="File" name="file" type="file" accept=".srt,.vtt" required help="An SRT or VTT file. One in the same language replaces the earlier one." error={errors.file} />
            {problem && !Object.keys(errors).length && (
              <p className="invalid-feedback m-0" role="alert">
                {problem}
              </p>
            )}
            <div>
              <Send busy={busy}>Save file</Send>
            </div>
          </form>
        </Modal.Body>
      </Modal>
    </>
  );
}
