"use client";

import { useState, type ReactNode } from "react";

type Props = { children: ReactNode; ask: string; yes: string; no?: string; busy?: boolean; onYes: () => void; className?: string };

/** A second look before something that cannot be undone, asked in place. */
export default function Confirm({ children, ask, yes, no = "Keep it", busy, onYes, className = "btn btn-link p-0" }: Props) {
  const [asking, setAsking] = useState(false);
  if (!asking)
    return (
      <button type="button" className={className} onClick={() => setAsking(true)}>
        {children}
      </button>
    );

  return (
    <div className="pact-confirm" role="group" aria-label={ask}>
      <p>{ask}</p>
      <button
        type="button"
        className="btn btn-danger btn-sm"
        aria-disabled={busy}
        onClick={() => {
          if (!busy) onYes();
        }}
      >
        {yes}
      </button>
      <button type="button" autoFocus className="btn btn-outline-light btn-sm" onClick={() => setAsking(false)}>
        {no}
      </button>
    </div>
  );
}
