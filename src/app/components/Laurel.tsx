import Link from "next/link";
import type { Laurel as Entry } from "@/lib/types";
import { laurelText } from "@/lib/format";

export const Branch = () => (
  <svg viewBox="0 -3 18 39" fill="currentColor" aria-hidden="true">
    <path d="M13.9 32.0Q10.8 33.8 7.4 31.4Q11.2 29.6 13.9 32.0ZM13.9 32.0Q12.2 29.4 14.0 26.4Q15.8 29.5 13.9 32.0ZM10.1 27.2Q6.9 28.5 4.1 25.6Q7.9 24.4 10.1 27.2ZM10.1 27.2Q8.8 24.5 11.1 22.0Q12.3 25.2 10.1 27.2ZM7.5 22.2Q4.2 22.9 2.2 19.7Q6.0 19.2 7.5 22.2ZM7.5 22.2Q6.6 19.5 9.3 17.6Q10.0 20.8 7.5 22.2ZM6.0 17.1Q2.8 17.2 1.6 13.7Q5.3 13.9 6.0 17.1ZM6.0 17.1Q5.7 14.4 8.5 13.3Q8.7 16.4 6.0 17.1ZM5.7 11.8Q2.6 11.4 2.4 7.8Q5.8 8.7 5.7 11.8ZM5.7 11.8Q5.8 9.2 8.7 8.9Q8.3 11.8 5.7 11.8ZM6.5 6.5Q3.6 5.5 4.2 2.2Q7.3 3.5 6.5 6.5ZM6.5 6.5Q7.0 4.0 9.8 4.4Q8.9 7.1 6.5 6.5ZM7.7 2.7Q6.5 0.5 8.3 -1.7Q9.4 0.9 7.7 2.7Z" />
  </svg>
);

/** A festival selection or award, between two laurel branches. */
export function Laurel({ entry, link = true }: { entry: Entry; link?: boolean }) {
  const where = `${entry.festival}${entry.year ? ` ${entry.year}` : ""}`;
  return (
    <p className="pact-laurel">
      <Branch />
      <span>
        {(entry.award || entry.premiere) && <strong>{entry.award ?? entry.premiere}</strong>}
        {link ? <Link href={`/festivals/${entry.festival_slug}/${entry.edition_slug}`}>{where}</Link> : where}
      </span>
      <Branch />
    </p>
  );
}

export const LaurelLine = ({ entry }: { entry: Entry }) => (
  <p className="laurel-line">
    <Branch />
    {laurelText(entry)}
  </p>
);
