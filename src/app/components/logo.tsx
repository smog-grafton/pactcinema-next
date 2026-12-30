import Link from "next/link";

/** Two overlapping frames: the film, and the people who agreed to show it. */
export const Mark = () => (
  <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
    <rect x="3" y="3" width="29" height="29" rx="5" fill="#c2452f" />
    <rect x="16" y="16" width="29" height="29" rx="5" fill="#f19c7d" />
    <path d="M16 21a5 5 0 0 1 5-5h11v11a5 5 0 0 1-5 5H16V21Z" fill="#fffefb" />
  </svg>
);

const Logo = ({ href = "/", name = "PactCinema" }: { href?: string; name?: string }) => (
  <div className="logo-default">
    <Link href={href}>
      <Mark />
      <span>{name}</span>
    </Link>
  </div>
);

export default Logo;
