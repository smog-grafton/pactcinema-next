"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Offcanvas } from "react-bootstrap";
import Logo from "@/components/logo";
import { within } from "@/lib/format";
import type { Me, Membership } from "@/lib/types";

const LINKS = [
  { href: "/studio", name: "Overview", icon: "ph-house" },
  { href: "/studio/films", name: "Films", icon: "ph-film-strip" },
  { href: "/studio/festivals", name: "Festivals", icon: "ph-ticket" },
  { href: "/studio/requests", name: "Screening requests", icon: "ph-projector-screen" },
  { href: "/studio/money", name: "Money", icon: "ph-wallet", hide: "editor" },
  { href: "/studio/team", name: "Team", icon: "ph-users" },
  { href: "/studio/profile", name: "Profile", icon: "ph-identification-card" },
];

export default function StudioFrame({ user, publisher, children }: { user: Me; publisher: Membership; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const router = useRouter();
  useEffect(() => setOpen(false), [path]);

  function change(id: string) {
    document.cookie = `pact_publisher=${id}; path=/; max-age=31536000; samesite=lax`;
    // A film or edition belongs to one publisher, so start again from the overview.
    router.push("/studio");
    router.refresh();
  }

  const active = (href: string) => (href === "/studio" ? path === href : within(path, href) || (href === "/studio/festivals" && path.startsWith("/studio/editions")));

  const nav = (
    <>
      {user.publishers.length > 1 ? (
        <label className="studio-who">
          <span className="visually-hidden">Working for</span>
          <select className="form-select" value={publisher.id} onChange={(event) => change(event.target.value)}>
            {user.publishers.map((each) => (
              <option key={each.id} value={each.id}>
                {each.name}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <p className="studio-who">{publisher.name}</p>
      )}
      <ul>
        {LINKS.filter((link) => link.hide !== publisher.role).map((link) => (
          <li key={link.href}>
            <Link href={link.href} className={active(link.href) ? "active" : ""} aria-current={path === link.href ? "page" : active(link.href) ? "true" : undefined}>
              <i className={`ph ${link.icon}`} aria-hidden="true" /> {link.name}
            </Link>
          </li>
        ))}
      </ul>
      <ul className="studio-out">
        <li>
          <Link href={`/publishers/${publisher.slug}`}>
            <i className="ph ph-eye" aria-hidden="true" /> Your public page
          </Link>
        </li>
        <li>
          <Link href="/help">
            <i className="ph ph-question" aria-hidden="true" /> Help
          </Link>
        </li>
        <li>
          <Link href="/">
            <i className="ph ph-sign-out" aria-hidden="true" /> Back to PactCinema
          </Link>
        </li>
      </ul>
    </>
  );

  return (
    <div className="studio">
      <header className="studio-bar">
        <button type="button" className="header-icon" aria-label="Open the studio menu" onClick={() => setOpen(true)}>
          <i className="ph ph-list" aria-hidden="true" />
        </button>
        <Logo href="/studio" name="Studio" />
      </header>
      <nav className="studio-nav" aria-label="Studio">
        <Logo href="/studio" name="Studio" />
        {nav}
      </nav>
      <main id="main" tabIndex={-1} className="studio-main">
        {children}
      </main>
      <Offcanvas show={open} onHide={() => setOpen(false)} className="mobile-offcanvas" aria-label="Studio menu">
        <Offcanvas.Header closeButton closeVariant="white">
          <Logo href="/studio" name="Studio" />
        </Offcanvas.Header>
        <Offcanvas.Body>
          <nav className="studio-nav is-drawer" aria-label="Studio">
            {nav}
          </nav>
        </Offcanvas.Body>
      </Offcanvas>
    </div>
  );
}
