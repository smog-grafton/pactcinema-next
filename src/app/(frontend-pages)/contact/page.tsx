import type { Metadata } from "next";
import BreadcrumbWidget from "@/components/BreadcrumbWidget";
import ContactForm from "@/components/ContactForm";
import { config, me } from "@/lib/api";

export const metadata: Metadata = { title: "Contact", alternates: { canonical: "/contact" } };

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ about?: string }> }) {
  const [user, site] = await Promise.all([me(), config()]);
  return (
    <>
      <BreadcrumbWidget title="Contact" lead="If somebody in a film is in danger, choose “A person’s safety”. Those messages go straight to the people who can take a film down." />
      <div className="container-fluid">
        <ContactForm user={user} topic={(await searchParams).about} />
        {site.email && (
          <p className="mt-5 text-quiet">
            Or email{" "}
            <a className="iq-view-all" href={`mailto:${site.email}`}>
              {site.email}
            </a>
          </p>
        )}
      </div>
    </>
  );
}
