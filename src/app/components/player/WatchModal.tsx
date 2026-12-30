"use client";

import { Modal } from "react-bootstrap";
import Alert from "@/components/Alert";
import Loader from "@/components/Loader";
import Player from "@/components/player/Player";
import { embedAddress, type PlayerOptions } from "@/lib/player/player";

export type Showing = { id: string; embed?: { kind: string; url: string }; player?: Pick<PlayerOptions, "kind" | "source" | "tracks" | "storyboard"> };

/** A film or trailer in a window over the page. Give it nothing while the address is still being asked for. */
export default function WatchModal({ show, title, showing, problem, onClose }: { show: boolean; title: string; showing: Showing | null; problem?: string; onClose: () => void }) {
  const embed = showing?.embed ? embedAddress(showing.embed.kind, showing.embed.url) : null;

  return (
    <Modal show={show} onHide={onClose} size="xl" centered aria-label={title}>
      <Modal.Header closeButton closeVariant="white">
        <Modal.Title as="h2">{title}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {problem ? (
          <Alert kind="bad" live>
            {problem}
          </Alert>
        ) : !showing ? (
          <Loader label="Opening the video" />
        ) : (
          <div className="trailer-frame">
            {embed ? <iframe src={embed} title={title} allow="autoplay; fullscreen; encrypted-media" allowFullScreen /> : showing.player && <Player id={showing.id} {...showing.player} title={title} pageKeys />}
          </div>
        )}
      </Modal.Body>
    </Modal>
  );
}

/** A trailer is a file of ours (`path`) or an address somewhere else (`url`). */
export function trailerShowing({ kind, path, url }: { kind: string; path: string | null; url: string | null }): Showing {
  const address = path ? `/api/backend/${path}` : (url ?? "");
  if (kind === "youtube" || kind === "vimeo") return { id: address, embed: { kind, url: address } };
  return { id: address, player: { kind: kind === "hls" ? "hls" : "mp4", source: (again) => (again ? `${address}${address.includes("?") ? "&" : "?"}again=${Date.now()}` : address) } };
}
