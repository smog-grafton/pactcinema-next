"use client";

import { useState } from "react";
import WatchModal, { type Showing } from "@/components/player/WatchModal";
import { call, message } from "@/lib/client";
import { playerFor, type Playback } from "@/lib/playback";

/** Lets the people who made a film check their own upload, with its subtitles, before anyone else sees it. */
export default function CutPreview({ address, title }: { address: string; title: string }) {
  const [show, setShow] = useState(false);
  const [showing, setShowing] = useState<Showing | null>(null);
  const [problem, setProblem] = useState("");
  const ask = () => call<{ data: Playback }>(`${address}/preview`, { method: "POST" }).then((answer) => answer.data);

  async function open() {
    setShow(true);
    setProblem("");
    setShowing(null);
    try {
      const playback = await ask();
      setShowing(playback.embed_url ? { id: playback.token, embed: { kind: playback.kind, url: playback.embed_url } } : { id: playback.token, player: playerFor(playback, ask) });
    } catch (error) {
      setProblem(message(error));
    }
  }

  return (
    <>
      <button type="button" className="btn btn-link p-0" onClick={open}>
        Watch it
      </button>
      <WatchModal show={show} title={title} showing={showing} problem={problem} onClose={() => setShow(false)} />
    </>
  );
}
