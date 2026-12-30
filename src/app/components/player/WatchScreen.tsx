"use client";

import Image from "@/components/Picture";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import Alert from "@/components/Alert";
import Loader from "@/components/Loader";
import { FilmAction } from "@/components/film/FilmActions";
import When from "@/components/When";
import { CallError, call, message } from "@/lib/client";
import { languages } from "@/lib/format";
import { playerFor, tellPlayed, type Playback } from "@/lib/playback";
import { clock, embedAddress } from "@/lib/player/player";
import { saveStop, stopFor } from "@/lib/progress";
import type { FilmDetail } from "@/lib/types";
import Player from "./Player";

type Episode = FilmDetail["seasons"][number]["episodes"][number];
type Playing = { playback: Playback; from: number; episode: Episode | null };

/** Nothing plays until the person asks. For a rental that press starts the clock, so the page says so first. */
export default function WatchScreen({ film, first }: { film: FilmDetail; first: Episode | null }) {
  const router = useRouter();
  const [episode, setEpisode] = useState(first);
  const [playing, setPlaying] = useState<Playing | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [resume, setResume] = useState(0);

  const ready = film.seasons.flatMap((season) => season.episodes.filter((item) => item.ready));
  const next = episode ? (ready[ready.findIndex((item) => item.id === episode.id) + 1] ?? null) : null;
  const page = `/films/${film.slug}`;

  useEffect(() => setResume(stopFor(film.slug, episode?.id)?.at ?? 0), [film.slug, episode?.id]);

  const ask = useCallback((item: Episode | null) => call<{ data: Playback }>(`films/${film.slug}/playback`, { method: "POST", body: { episode_id: item?.id } }).then((answer) => answer.data), [film.slug]);

  async function start(at: number, item = episode) {
    setBusy(true);
    setProblem("");
    try {
      setPlaying({ playback: await ask(item), from: at, episode: item });
    } catch (error) {
      setPlaying(null);
      setProblem(error instanceof CallError && error.status === 404 ? "This film is no longer on PactCinema." : message(error));
    }
    setBusy(false);
  }

  /** Choosing an episode inside the player is asking to play it, so it starts without another press. */
  function change(id: number | string) {
    const item = ready.find((one) => one.id === Number(id));
    if (!item) return;
    setEpisode(item);
    window.history.replaceState(null, "", `/watch/${film.slug}?episode=${item.id}`);
    void start(stopFor(film.slug, item.id)?.at ?? 0, item);
  }

  if (playing) {
    const { playback, from, episode: now } = playing;
    if (playback.embed_url) {
      const embed = embedAddress(playback.kind, playback.embed_url);
      return (
        <div className="watch-screen is-playing">
          <Link className="watch-back" href={page}>
            <i className="ph ph-caret-left" aria-hidden="true" /> {film.title}
          </Link>
          {embed && <iframe src={embed} title={now?.title ?? film.title} allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowFullScreen onLoad={() => tellPlayed(playback.token, "first_frame")} />}
          {next && (
            <button type="button" className="btn btn-dark watch-next" onClick={() => change(next.id)}>
              Next episode: {next.title}
            </button>
          )}
        </div>
      );
    }
    return (
      <div className="watch-screen is-playing">
        <Player
          id={playback.token}
          {...playerFor(playback, () => ask(now))}
          title={film.title}
          subtitle={now ? `${now.number}. ${now.title}` : undefined}
          poster={now?.still ?? film.still}
          startAt={from}
          pageKeys
          back={{
            label: "Back to the film page",
            href: page,
            onClick: (event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey) return;
              event.preventDefault();
              router.push(page);
            },
          }}
          episodes={ready.length > 1 ? film.seasons.flatMap((season) => season.episodes.filter((item) => item.ready).map((item) => ({ id: item.id, title: `${item.number}. ${item.title}`, group: film.seasons.length > 1 ? season.name : undefined, current: item.id === now?.id }))) : undefined}
          onEpisode={change}
          next={next && { title: next.title }}
          onNext={() => next && change(next.id)}
          onFirstFrame={() => tellPlayed(playback.token, "first_frame")}
          onFailure={() => tellPlayed(playback.token, "failure")}
          onTime={(at, length) => saveStop({ slug: film.slug, episode: now?.id, title: now ? `${film.title}: ${now.title}` : film.title, still: now?.still ?? film.still, at, length })}
        />
      </div>
    );
  }

  const { viewer } = film;
  const still = episode?.still ?? film.still;

  return (
    <div className="watch-screen">
      {still && <Image className="watch-still" src={still} alt="" fill sizes="100vw" priority />}
      <Link className="watch-back" href={page}>
        <i className="ph ph-caret-left" aria-hidden="true" /> {film.title}
      </Link>
      <div className="pact-note">
        <h1>{episode ? `${film.title}: ${episode.title}` : film.title}</h1>
        <p className="note-facts">
          {languages(film)}.{film.subtitles.length + film.captions.length > 0 && " Change the subtitles at any time while it plays."}
        </p>
        {film.content_note && <p className="note-facts">{film.content_note}</p>}
        {viewer.can_watch ? (
          <>
            {viewer.rental && (
              <p className="note-facts">
                {viewer.rental.started ? (
                  <>
                    Your rental ends <When iso={viewer.rental.until!} />.
                  </>
                ) : (
                  <strong>Your {viewer.rental.hours} hours start when you press play.</strong>
                )}
              </p>
            )}
            <div className="note-actions">
              <button type="button" className="btn btn-primary" disabled={busy} onClick={() => start(resume)}>
                {busy ? <Loader label="Opening the film" /> : (
                  <>
                    <i className="ph-fill ph-play" aria-hidden="true" /> {resume ? `Play from ${clock(resume)}` : "Play"}
                  </>
                )}
              </button>
              {resume > 0 && !busy && (
                <button type="button" className="btn btn-link" onClick={() => start(0)}>
                  Play from the beginning
                </button>
              )}
            </div>
          </>
        ) : (
          <FilmAction film={film} />
        )}
        {problem && (
          <div className="mt-3">
            <Alert kind="bad" live>
              {problem}
            </Alert>
          </div>
        )}
      </div>
    </div>
  );
}
