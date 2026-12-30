import Link from "next/link";
import type { ReactNode } from "react";

type Props = { title: string; lead?: ReactNode; back?: { href: string; name: string }; children?: ReactNode };

/** The heading of a studio page, with its main action beside it. */
export default function StudioHead({ title, lead, back, children }: Props) {
  return (
    <div className="studio-head">
      <div>
        {back && (
          <Link className="pact-back" href={back.href}>
            <i className="ph ph-caret-left" aria-hidden="true" /> {back.name}
          </Link>
        )}
        <h1>{title}</h1>
        {lead && <p>{lead}</p>}
      </div>
      {children}
    </div>
  );
}
