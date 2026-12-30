"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="container-fluid">
      <div className="pact-empty pt-5 mt-5" role="alert">
        <h1>This page did not load</h1>
        <p>The film library did not answer. Nothing you did is lost, and no payment was taken by this error.</p>
        <div className="d-flex flex-wrap gap-3">
          <button type="button" className="btn btn-primary" onClick={reset}>
            Try again
          </button>
          <Link className="btn btn-outline-light" href="/">
            Home
          </Link>
        </div>
        {error.digest && <p className="text-quiet small mt-4">If it keeps happening, tell us this code: {error.digest}</p>}
      </div>
    </div>
  );
}
