import type { Metadata } from "next";
import BreadcrumbWidget from "@/components/BreadcrumbWidget";
import RequestStatus, { type ScreeningRequest } from "@/components/request/RequestStatus";
import { data, me } from "@/lib/api";

// The private key is in the address, so it must not leak to other sites through links.
export const metadata: Metadata = { title: "Your request", robots: { index: false }, referrer: "no-referrer" };

type Props = { params: Promise<{ reference: string }>; searchParams: Promise<{ key?: string }> };

export default async function RequestStatusPage({ params, searchParams }: Props) {
  const { reference } = await params;
  const given = (await searchParams).key;
  const key = typeof given === "string" ? given : "";
  const [request, user] = await Promise.all([data<ScreeningRequest>(`screening-requests/${encodeURIComponent(reference)}${key ? `?key=${encodeURIComponent(key)}` : ""}`), me()]);

  return (
    <>
      <BreadcrumbWidget title={request.film.title} lead={`${request.type === "education" ? "Class use" : "Screening"} request ${request.reference}`} back={user ? { href: "/library", name: "Library" } : undefined} />
      <div className="container-fluid">
        <RequestStatus start={request} accessKey={key} signedIn={!!user} />
      </div>
    </>
  );
}
