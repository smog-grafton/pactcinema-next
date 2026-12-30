"use client";

import { useState } from "react";
import WatchModal, { trailerShowing, type Showing } from "@/components/player/WatchModal";
import { call, message } from "@/lib/client";

type Trailer = { kind: string; url: string | null; path: string | null };

export default function TrailerButton({ slug, title }: { slug: string; title: string }) {
  const [show, setShow] = useState(false);
  const [trailer, setTrailer] = useState<Showing | null>(null);
  const [problem, setProblem] = useState("");

  async function open() {
    setShow(true);
    setProblem("");
    if (trailer) return;
    try {
      setTrailer(trailerShowing((await call<{ data: Trailer }>(`films/${slug}/trailer`)).data));
    } catch (error) {
      setProblem(message(error));
    }
  }

  return (
    <>
      <button type="button" className="btn btn-outline-light" onClick={open}>
        <i className="ph ph-play" aria-hidden="true" /> Watch the trailer
      </button>
      <WatchModal show={show} title={`${title}: trailer`} showing={trailer} problem={problem} onClose={() => setShow(false)} />
    </>
  );
}
