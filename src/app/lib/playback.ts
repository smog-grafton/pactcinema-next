"use client";

import type { PlayerOptions, PlayerStoryboard } from "@/lib/player/player";
import { CallError, call, message } from "./client";

export type Playback = {
  token: string;
  kind: string;
  embed_url: string | null;
  storyboard: Omit<PlayerStoryboard, "src"> | null;
  tracks: { id: number; kind: "subtitles" | "captions"; language: string; label: string; default: boolean }[];
};

const base = (token: string) => `/api/backend/playback/${token}`;

/** What our player needs to play this session, and to carry on when it runs out during a long pause. */
export function playerFor(playback: Playback, renew: () => Promise<Playback>): Pick<PlayerOptions, "kind" | "source" | "tracks" | "storyboard"> {
  let { token } = playback;
  let times = 0;

  return {
    kind: playback.kind === "hls" ? "hls" : "mp4",
    tracks: playback.tracks.map((track) => ({ ...track, src: `${base(playback.token)}/tracks/${track.id}` })),
    storyboard: playback.storyboard && { ...playback.storyboard, src: `${base(playback.token)}/storyboard` },
    source: async (again) => {
      const address = () => `${base(token)}/stream${times ? `?again=${times}` : ""}`;
      if (!again) return address();
      times++;
      try {
        // A film in a bucket answers with a redirect. That is a yes as well, and there is no need to follow it.
        const answer = await fetch(address(), { headers: { Range: "bytes=0-0" }, redirect: "manual", cache: "no-store" });
        if (![401, 403, 404, 410].includes(answer.status)) return address();
        token = (await renew()).token;
      } catch (error) {
        // Refused is final. A lost connection is not: the player waits and asks again.
        if (error instanceof CallError && error.status > 0) throw new Error(error.status === 404 ? "This film is no longer on PactCinema." : message(error));
      }
      return address();
    },
  };
}

export const tellPlayed = (token: string, event: "first_frame" | "failure") => void call(`playback/${token}/events`, { method: "POST", body: { event } }).catch(() => null);
