"use client";

import { useState, type FormEvent } from "react";
import { useSession } from "@/ClientLayout";
import Confirm from "@/components/Confirm";
import State from "@/components/State";
import { Input, Send } from "@/components/form/Field";
import { useSend, values } from "@/components/form/useSend";
import { joined, minutes } from "@/lib/format";
import type { StudioFilm, Version } from "@/lib/studio-types";
import type { Place } from "@/lib/types";
import type { Part } from "./FilmEditor";
import CutPreview from "./CutPreview";
import TrackForm from "./TrackForm";
import Uploader from "./Uploader";

type Props = Part & { languages: Place[] };

export default function FilmVideo(props: Props) {
  const { film, locked, setFilm, address, languages } = props;
  const series = film.format === "series";
  const seasons = [...new Set(film.episodes.map((episode) => episode.season))];
  // Staff can attach a video to a whole series, for example a trailer cut. Show it with the rest.
  const loose = film.versions.filter((version) => !version.episode_id);

  return (
    <section id="video">
      <h2 className="main-title">{series ? "Episodes" : "The film"}</h2>
      {!series && (
        <>
          <Versions {...props} versions={loose} />
          {!locked && <Uploader address={address} languages={languages} first={!loose.length} onSaved={setFilm} />}
          {locked && !loose.length && <p>No video has been uploaded.</p>}
        </>
      )}
      {series && (
        <>
          {seasons.map((season) => (
            <div key={season} className="season">
              <h3>{season}</h3>
              {film.episodes
                .filter((episode) => episode.season === season)
                .map((episode) => (
                  <EpisodeBox key={episode.id} {...props} episode={episode} />
                ))}
            </div>
          ))}
          {!film.episodes.length && locked && <p>No episodes have been added.</p>}
          {!locked && <AddEpisode {...props} next={Math.max(1, seasons.length)} />}
        </>
      )}
    </section>
  );
}

function Versions({ film, setFilm, address, locked, languages, versions }: Props & { versions: Version[] }) {
  const { say } = useSession();
  const { busy, problem, send } = useSend();

  async function remove(version: Version) {
    const answer = await send<{ data: StudioFilm }>(`${address}/versions/${version.id}`, "DELETE");
    if (answer) {
      setFilm(answer.data);
      say(`${version.label} removed.`);
    }
  }

  if (!versions.length) return null;
  return (
    <ul className="cut-list">
      {versions.map((version) => (
        <li key={version.id}>
          <div className="cut-head">
            <strong>{version.label}</strong>
            <State of={version.approved ? ["Approved", "is-good"] : ["Being checked", film.state === "in_review" ? "is-wait" : ""]} />
          </div>
          <p>
            {[minutes(version.runtime), version.height ? `${version.height}p` : "", version.audio.length ? `spoken in ${joined(version.audio)}` : ""].filter(Boolean).join(", ")}
            {version.tracks.length ? `. With ${joined(version.tracks.map((track) => (track.kind === "captions" ? track.label : `${track.label} subtitles`)))}.` : ". No subtitles or captions yet."}
          </p>
          <div className="cut-actions">
            <CutPreview address={`${address}/versions/${version.id}`} title={`${film.title}: ${version.label}`} />
            {!locked && <TrackForm address={`${address}/versions/${version.id}/tracks`} cut={version.label} languages={languages} onSaved={setFilm} />}
            {!locked && !version.approved && (
              <Confirm ask={`Remove ${version.label} and its subtitles?`} yes="Remove" busy={busy} onYes={() => remove(version)}>
                Remove this cut
              </Confirm>
            )}
          </div>
        </li>
      ))}
      {problem && (
        <li className="invalid-feedback" role="alert">
          {problem}
        </li>
      )}
    </ul>
  );
}

function EpisodeBox(props: Props & { episode: StudioFilm["episodes"][number] }) {
  const { film, setFilm, address, locked, languages, episode } = props;
  const { busy, problem, send } = useSend();
  const versions = film.versions.filter((version) => version.episode_id === episode.id);

  async function remove() {
    const answer = await send<{ data: StudioFilm }>(`${address}/episodes/${episode.id}`, "DELETE");
    if (answer) setFilm(answer.data);
  }

  return (
    <details className="episode-box" open={!versions.length && !locked}>
      <summary>
        <span>
          {episode.number}. {episode.title}
        </span>
        <State of={!versions.length ? ["No video yet", "is-bad"] : versions.some((version) => version.approved) ? ["Approved", "is-good"] : ["Uploaded", ""]} />
      </summary>
      {episode.summary && <p>{episode.summary}</p>}
      <Versions {...props} versions={versions} />
      {!locked && <Uploader address={address} episode={episode.id} languages={languages} first={!versions.length} onSaved={setFilm} />}
      {!locked && !versions.some((version) => version.approved) && (
        <Confirm ask={`Remove ${episode.title} and its video?`} yes="Remove" busy={busy} onYes={remove}>
          Remove this episode
        </Confirm>
      )}
      {problem && (
        <p className="invalid-feedback" role="alert">
          {problem}
        </p>
      )}
    </details>
  );
}

function AddEpisode({ setFilm, address, next }: Props & { next: number }) {
  const { say } = useSession();
  const { busy, problem, errors, send } = useSend();
  const [key, setKey] = useState(0);

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const given = values(event.currentTarget);
    const answer = await send<{ data: StudioFilm }>(`${address}/episodes`, "POST", given);
    if (!answer) return;
    setFilm(answer.data);
    setKey((current) => current + 1);
    say(`${given.title} added.`);
  }

  return (
    <form method="post" key={key} className="pact-form add-box" onSubmit={add}>
      <h3>Add an episode</h3>
      <div className="pair">
        <Input label="Title" name="title" maxLength={190} error={errors.title} />
        <Input label="Season" name="season" type="number" min={1} max={50} defaultValue={next} error={errors.season} />
      </div>
      <Input label="In one sentence" name="summary" maxLength={1000} optional error={errors.summary} />
      {problem && !Object.keys(errors).length && (
        <p className="invalid-feedback m-0" role="alert">
          {problem}
        </p>
      )}
      <div>
        <Send busy={busy} className="btn-outline-light">
          Add episode
        </Send>
      </div>
    </form>
  );
}
