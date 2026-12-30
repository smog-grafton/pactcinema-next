"use client";

import { useEffect, useRef } from "react";
import { Player as Engine, type HlsLibrary, type PlayerOptions } from "@/lib/player/player";
import "@/lib/player/player.css";

/** Puts our player on a page. `id` names what is playing: a new one starts a new film in the same place. */
export default function Player({ id, ...options }: PlayerOptions & { id: string }) {
  const host = useRef<HTMLDivElement>(null);
  const latest = useRef(options);
  useEffect(() => {
    latest.current = options;
  });

  useEffect(() => {
    const player = new Engine(host.current!, {
      hls: () => import("hls.js").then((library) => library.default as unknown as HlsLibrary),
      ...latest.current,
      onEpisode: (episode) => latest.current.onEpisode?.(episode),
      onNext: () => latest.current.onNext?.(),
      onFirstFrame: () => latest.current.onFirstFrame?.(),
      onFailure: () => latest.current.onFailure?.(),
      onTime: (seconds, length) => latest.current.onTime?.(seconds, length),
    });
    return () => player.destroy();
  }, [id]);

  return <div ref={host} />;
}
