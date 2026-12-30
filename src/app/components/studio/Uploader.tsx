"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useSession } from "@/ClientLayout";
import Alert from "@/components/Alert";
import Confirm from "@/components/Confirm";
import Picks from "@/components/form/Picks";
import { CallError, call, fieldErrors, message } from "@/lib/client";
import type { StudioFilm } from "@/lib/studio-types";
import type { Place } from "@/lib/types";
import { Upload, UploadError, isStopped, lookInside, sayProgress, sizeOf, whyNot, type Ask, type UploadProgress, type VideoFacts } from "@/lib/upload";

type Props = { address: string; purpose?: "version" | "trailer"; episode?: number; languages?: Place[]; first?: boolean; onSaved: (film: StudioFilm) => void };

const MOST = { version: 20 * 1024 ** 3, trailer: 1024 ** 3 };

const ask: Ask = async (method, address, body, signal) => {
  try {
    return (await call<{ data: unknown } | undefined>(address, { method, body, signal }))?.data;
  } catch (error) {
    throw error instanceof CallError ? new UploadError(error.message, error.status, error.errors) : error;
  }
};

/** Sending starts as soon as a file is chosen, so the details can be filled in while it is on its way. */
export default function Uploader({ address, purpose = "version", episode, languages = [], first = true, onSaved }: Props) {
  const { say } = useSession();
  const id = useId();
  const trailer = purpose === "trailer";
  const uploads = `/api/backend/${address}/uploads`;

  const [file, setFile] = useState<File | null>(null);
  const [facts, setFacts] = useState<VideoFacts | null>(null);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [audio, setAudio] = useState<string[]>([]);
  const [label, setLabel] = useState(first ? "Festival cut" : "");
  const [wanted, setWanted] = useState(trailer);
  const [over, setOver] = useState(false);
  const [problem, setProblem] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const upload = useRef<Upload | null>(null);
  const finishing = useRef(false);

  const stage = progress?.stage;
  const moving = stage === "opening" || stage === "sending" || stage === "waiting";

  useEffect(() => () => upload.current?.pause(), []);
  useEffect(() => {
    if (!moving) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [moving]);

  function clear() {
    upload.current = null;
    setFile(null);
    setFacts(null);
    setProgress(null);
    setWanted(trailer);
    setErrors({});
  }

  async function choose(next?: File) {
    if (!next) return;
    setProblem("");
    const wrong = await whyNot(next, MOST[purpose]);
    if (wrong) return setProblem(wrong);
    clear();
    setFile(next);
    setFacts(await lookInside(next));
    upload.current = new Upload(next, { address: uploads, purpose, ask, onProgress: setProgress });
    void send();
  }

  async function send() {
    setProblem("");
    try {
      await upload.current?.send();
    } catch (error) {
      if (isStopped(error)) return;
      setProblem(error instanceof UploadError ? (error.errors.size?.[0] ?? error.message) : "The upload stopped. Continue it in a moment.");
    }
  }

  // Everything arrived and the details are known: whichever comes last sets this off.
  useEffect(() => {
    const sent = upload.current?.id;
    if (stage !== "sent" || !wanted || !sent || finishing.current) return;
    finishing.current = true;
    call<{ data: StudioFilm }>(`${uploads}/${sent}/finish`, { method: "POST", body: trailer ? {} : { label, audio_languages: audio, ...(episode ? { episode_id: episode } : {}) } })
      .then((answer) => {
        say(trailer ? "Trailer uploaded." : "Film uploaded.");
        clear();
        setAudio([]);
        setLabel("");
        onSaved(answer.data);
      })
      .catch((error) => {
        const told = fieldErrors(error);
        // The file itself is wrong, so sending it again would not help.
        if (told.file) clear();
        else setWanted(false);
        setErrors(told);
        setProblem(told.file ?? told.upload ?? (Object.keys(told).length ? "" : message(error)));
      })
      .finally(() => (finishing.current = false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, wanted]);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!trailer && !label.trim()) return setErrors({ label: "Name this cut, for example Festival cut." });
    if (!trailer && !audio.length) return setErrors({ audio_languages: "Add at least one spoken language. For a film without speech, choose the language of its titles." });
    setErrors({});
    setProblem("");
    setWanted(true);
  }

  return (
    <form method="post" className="pact-form uploader" onSubmit={save}>
      {!file ? (
        <div
          className={`upload-drop${over ? " is-over" : ""}`}
          onDragOver={(event) => {
            event.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            setOver(false);
            void choose(event.dataTransfer.files[0]);
          }}
        >
          <i className="ph ph-film-strip" aria-hidden="true" />
          <div>
            <p className="upload-title">{trailer ? "Drop the trailer here" : first ? "Drop the film here" : "Drop another cut here"}</p>
            <p id={`${id}-about`}>MP4 with H.264 picture and AAC sound, up to {sizeOf(MOST[purpose])}. An upload that was cut off continues when you choose the same file again.</p>
            <label className="btn btn-outline-light">
              Choose a file
              <input
                type="file"
                className="visually-hidden"
                accept="video/mp4,.mp4,.m4v"
                aria-describedby={`${id}-about`}
                onChange={(event) => {
                  void choose(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </label>
          </div>
        </div>
      ) : (
        <>
          <div>
            <p className="upload-title">{file.name}</p>
            <p className="upload-facts">{[sizeOf(file.size), facts?.seconds ? `${Math.max(1, Math.round(facts.seconds / 60))} min` : "", facts?.height ? `${facts.width} × ${facts.height}` : ""].filter(Boolean).join(", ")}</p>
            <progress className="pact-progress" max={file.size} value={progress?.sent ?? 0} aria-label={`Uploading ${file.name}`} />
            <p className="mb-0" role="status">
              {!progress ? "Getting ready." : stage === "sent" && !wanted ? "All of it arrived. Answer the questions below to finish." : sayProgress(progress)}
            </p>
            <div className="cut-actions">
              {moving && (
                <button type="button" className="btn btn-link p-0" onClick={() => upload.current?.pause()}>
                  Pause
                </button>
              )}
              {stage === "paused" && (
                <button type="button" className="btn btn-link p-0" onClick={() => void send()}>
                  Continue
                </button>
              )}
              {stage !== "sent" && (
                <Confirm
                  ask="Stop this upload and throw away what has arrived?"
                  yes="Cancel the upload"
                  onYes={() => {
                    void upload.current?.cancel();
                    clear();
                  }}
                >
                  Cancel
                </Confirm>
              )}
            </div>
          </div>
          {!trailer && (
            <>
              <fieldset disabled={wanted} className="pact-form">
                <div>
                  <label className="form-label" htmlFor={`${id}-label`}>
                    Name of this cut
                  </label>
                  <input id={`${id}-label`} className="form-control" value={label} onChange={(event) => setLabel(event.target.value)} maxLength={120} aria-invalid={errors.label ? true : undefined} />
                  {errors.label && <div className="invalid-feedback">{errors.label}</div>}
                </div>
                <Picks label="Languages spoken in it" options={languages} value={audio} onChange={setAudio} max={8} error={errors.audio_languages} />
              </fieldset>
              <div>
                {wanted ? (
                  <p className="mb-0" role="status">
                    {stage === "sent" ? "Saving this cut." : "This cut is saved as soon as all of it has arrived. Keep this page open."}{" "}
                    {stage !== "sent" && (
                      <button type="button" className="btn btn-link p-0 align-baseline" onClick={() => setWanted(false)}>
                        Change the details
                      </button>
                    )}
                  </p>
                ) : (
                  <button className="btn btn-primary">Save this cut</button>
                )}
              </div>
            </>
          )}
        </>
      )}
      {problem && (
        <Alert kind="bad" live>
          {problem}
        </Alert>
      )}
    </form>
  );
}
