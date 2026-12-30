import Link from "next/link";
import type { ReactNode } from "react";

type Props = { title: string; lead?: ReactNode; back?: { href: string; name: string }; children?: ReactNode };

/** The heading of an ordinary page. */
const BreadcrumbWidget = ({ title, lead, back, children }: Props) => (
  <div className="iq-breadcrumb">
    <div className="container-fluid">
      {back && (
        <Link className="pact-back" href={back.href}>
          <i className="ph ph-caret-left" aria-hidden="true" /> {back.name}
        </Link>
      )}
      <h1>{title}</h1>
      {lead && <p className="lead">{lead}</p>}
      {children}
    </div>
  </div>
);

export default BreadcrumbWidget;
