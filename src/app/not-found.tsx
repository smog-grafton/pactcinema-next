import type { Metadata } from "next";
import Link from "next/link";
import Logo from "@/components/logo";

export const metadata: Metadata = { title: "Not found" };

/** Also what a withdrawn film answers, so it says nothing about whether one was ever here. */
export default function NotFound() {
  return (
    <main id="main" tabIndex={-1} className="container-fluid pt-4">
      <Logo />
      <div className="pact-empty pt-5 mt-5">
        <h1>There is nothing at this address</h1>
        <p>The link may be old, or the page is no longer public.</p>
        <div className="d-flex flex-wrap gap-3">
          <Link className="btn btn-primary" href="/films">
            See the films
          </Link>
          <Link className="btn btn-outline-light" href="/search">
            Search
          </Link>
        </div>
      </div>
    </main>
  );
}
