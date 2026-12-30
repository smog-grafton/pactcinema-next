"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { within } from "@/lib/format";

const LINKS = [
  { href: "/", name: "Home", icon: "ph-house" },
  { href: "/films", name: "Films", icon: "ph-film-reel" },
  { href: "/festivals", name: "Festivals", icon: "ph-ticket" },
  { href: "/search", name: "Search", icon: "ph-magnifying-glass" },
  { href: "/library", name: "Library", icon: "ph-film-strip" },
];

const MobileFooter = () => {
  const path = usePathname();
  return (
    <nav className="streamit-mobile-footer-menu" aria-label="Shortcuts">
      <ul>
        {LINKS.map(({ href, name, icon }) => {
          const on = href === "/" ? path === "/" : within(path, href);
          return (
            <li key={href}>
              <Link href={href} className={on ? "active" : ""} aria-current={path === href ? "page" : undefined}>
                <i className={`${on ? "ph-fill" : "ph"} ${icon}`} aria-hidden="true" />
                {name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

export default MobileFooter;
