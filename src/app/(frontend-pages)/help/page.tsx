import type { Metadata } from "next";
import Link from "next/link";
import BreadcrumbWidget from "@/components/BreadcrumbWidget";
import { data } from "@/lib/api";

export const metadata: Metadata = { title: "Help", description: "Watching, paying, passes and screenings: the questions people ask most.", alternates: { canonical: "/help" } };

export default async function HelpPage() {
  const questions = await data<{ question: string; answer: string }[]>("faqs");
  return (
    <>
      <BreadcrumbWidget title="Help" lead="Watching, paying, passes and screenings." />
      <div className="container-fluid">
        <div style={{ maxWidth: "52rem" }}>
          {questions.map((item) => (
            <details className="iq-accordian-block" key={item.question}>
              <summary>
                {item.question}
                <i className="ph ph-plus" aria-hidden="true" />
              </summary>
              <div className="iq-accordian-details">
                <p>{item.answer}</p>
              </div>
            </details>
          ))}
        </div>
        <p className="mt-5">
          Something else?{" "}
          <Link className="iq-view-all" href="/contact">
            Write to us
          </Link>
          .
        </p>
      </div>
    </>
  );
}
