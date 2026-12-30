"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Dropdown, Offcanvas } from "react-bootstrap";
import { useSession } from "@/ClientLayout";
import Logo from "@/components/logo";
import { call } from "@/lib/client";
import { within } from "@/lib/format";

const LINKS = [
  { href: "/films", name: "Films" },
  { href: "/festivals", name: "Festivals" },
  { href: "/collections", name: "Collections" },
  { href: "/screenings", name: "Host a screening" },
  { href: "/publish", name: "Publish with us" },
];

const HeaderDefault = () => {
  const { me, setMe, say, signInAddress } = useSession();
  const [open, setOpen] = useState(false);
  const [stuck, setStuck] = useState(false);
  const path = usePathname();
  const router = useRouter();

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    const look = () => setStuck(window.scrollY > 8);
    look();
    window.addEventListener("scroll", look, { passive: true });
    return () => window.removeEventListener("scroll", look);
  }, []);

  async function signOut() {
    await call("/api/session", { method: "DELETE" }).catch(() => null);
    setMe(null);
    say("You are signed out.");
    router.push("/");
    router.refresh();
  }

  const nav = (
    <ul className="iq-nav-menu">
      {LINKS.map((link) => (
        <li key={link.href}>
          <Link href={link.href} className={within(path, link.href) ? "active" : ""} aria-current={path === link.href ? "page" : undefined}>
            {link.name}
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <header className={`header-default header-sticky ${stuck ? "is-stuck" : ""}`}>
      <div className="iq-navbar">
        <div className="landing-header">
          <button type="button" className="header-icon d-only-small ms-n2" aria-label="Open the menu" onClick={() => setOpen(true)}>
            <i className="ph ph-list" aria-hidden="true" />
          </button>
          <Logo />
          <nav className="d-only-large" aria-label="Main">
            {nav}
          </nav>
          <div className="header-right">
            <Link href="/search" className="header-icon" aria-label="Search">
              <i className="ph ph-magnifying-glass" aria-hidden="true" />
            </Link>
            {me ? (
              <Dropdown align="end">
                <Dropdown.Toggle as="button" type="button" className="header-icon" bsPrefix="pact" aria-label={`Account menu for ${me.name}`}>
                  <i className="ph ph-user-circle" aria-hidden="true" />
                </Dropdown.Toggle>
                <Dropdown.Menu className="dropdown-user-menu">
                  <div className="who">
                    <strong className="text-white d-block">{me.name}</strong>
                    <span className="text-quiet small">{me.email}</span>
                  </div>
                  <Dropdown.Item as={Link} href="/library">
                    <i className="ph ph-film-strip" aria-hidden="true" /> Library
                  </Dropdown.Item>
                  {me.publishers.length > 0 && (
                    <Dropdown.Item as={Link} href="/studio">
                      <i className="ph ph-projector-screen" aria-hidden="true" /> Publisher studio
                    </Dropdown.Item>
                  )}
                  <Dropdown.Item as={Link} href="/account">
                    <i className="ph ph-gear" aria-hidden="true" /> Account
                  </Dropdown.Item>
                  <Dropdown.Item as="button" type="button" onClick={signOut}>
                    <i className="ph ph-sign-out" aria-hidden="true" /> Sign out
                  </Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown>
            ) : (
              <Link className="btn btn-outline-light btn-sm" href={signInAddress(path === "/" ? "/library" : path)}>
                Sign in
              </Link>
            )}
          </div>
        </div>
      </div>
      <Offcanvas show={open} onHide={() => setOpen(false)} className="mobile-offcanvas" aria-label="Menu">
        <Offcanvas.Header closeButton closeVariant="white">
          <Logo />
        </Offcanvas.Header>
        <Offcanvas.Body>
          <nav aria-label="Main">{nav}</nav>
        </Offcanvas.Body>
      </Offcanvas>
    </header>
  );
};

export default HeaderDefault;
