import Link from "next/link";
import PayMarks from "@/components/checkout/PayMarks";
import Logo from "@/components/logo";
import { canSwitchCountry } from "@/lib/backend";
import type { SiteConfig } from "@/lib/types";
import CountrySwitch from "./CountrySwitch";

const COLUMNS = [
  {
    title: "Watch",
    links: [
      { href: "/films", name: "All films" },
      { href: "/films?access=free", name: "Free films" },
      { href: "/festivals", name: "Festivals" },
      { href: "/collections", name: "Collections" },
    ],
  },
  {
    title: "Use a film",
    links: [
      { href: "/screenings", name: "Host a screening" },
      { href: "/classrooms", name: "Use a film in class" },
      { href: "/help", name: "Help" },
    ],
  },
  {
    title: "Publish",
    links: [
      { href: "/publish", name: "For festivals and filmmakers" },
      { href: "/publish#money", name: "How the money is shared" },
      { href: "/studio", name: "Publisher studio" },
    ],
  },
];

const NETWORKS: Record<string, string> = { facebook: "Facebook", x: "X", instagram: "Instagram", youtube: "YouTube" };

const FooterDefault = ({ config }: { config: SiteConfig }) => (
  <footer className="footer-default">
    <div className="container-fluid">
      <div className="footer-top row g-4 g-lg-5">
        <div className="col-lg-4">
          <Logo />
          <p className="mt-3 mb-0" style={{ maxWidth: "34ch" }}>
            {config.description ?? "Human-rights and festival films, streamed with the permission of the people who made them."}
          </p>
        </div>
        {COLUMNS.map((column) => (
          <div className="col-6 col-md-4 col-lg-2" key={column.title}>
            <h2 className="footer-link-title">{column.title}</h2>
            <ul className="footer-menu">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href}>{link.name}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="col-6 col-md-4 col-lg-2">
          <h2 className="footer-link-title">PactCinema</h2>
          <ul className="footer-menu">
            {config.pages.map((page) => (
              <li key={page.slug}>
                <Link href={`/pages/${page.slug}`}>{page.name}</Link>
              </li>
            ))}
            <li>
              <Link href="/contact">Contact</Link>
            </li>
          </ul>
        </div>
      </div>
      {config.pay_with.length > 0 && (
        <p className="footer-pay">
          Rent with <PayMarks names={config.pay_with} />
        </p>
      )}
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} PactCinema. Films belong to the people who made them.</span>
        {Object.keys(config.social).length > 0 && (
          <span className="d-flex gap-3">
            {Object.entries(config.social).map(([name, url]) => (
              <a key={name} href={url} rel="noopener noreferrer" target="_blank" className="text-reset">
                {NETWORKS[name] ?? name}
              </a>
            ))}
          </span>
        )}
        {canSwitchCountry ? <CountrySwitch country={config.country} /> : config.country && <span>Showing films for {config.country.name}</span>}
      </div>
    </div>
  </footer>
);

export default FooterDefault;
