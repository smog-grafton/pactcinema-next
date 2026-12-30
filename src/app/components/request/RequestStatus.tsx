"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useSession } from "@/ClientLayout";
import Alert from "@/components/Alert";
import CheckoutModal from "@/components/checkout/CheckoutModal";
import { useSend } from "@/components/form/useSend";
import { day } from "@/lib/format";

export type ScreeningRequest = {
  id: number;
  reference: string;
  type: "education" | "screening";
  film: { title: string; slug: string | null };
  status: string;
  organisation: string | null;
  where: string;
  starts_on: string;
  ends_on: string | null;
  audience_size: number;
  quote: { amount: number; label: string; currency: string; terms: string | null; expires_on: string | null } | null;
  can_accept: boolean;
  can_pay: boolean;
  events: { event: string; note: string | null; at: string }[];
  created_at: string;
};

export const REQUEST_STATE: Record<string, { name: string; about: string; tone: "" | "is-good" | "is-wait" | "is-bad" }> = {
  new: { name: "Received", about: "We have your request and will start on it soon.", tone: "is-wait" },
  in_review: { name: "Being checked", about: "We are checking the rights for your place and date.", tone: "is-wait" },
  quoted: { name: "Quote ready", about: "Read the terms, then accept or cancel. Nothing is owed until you accept.", tone: "is-wait" },
  accepted: { name: "Waiting for payment", about: "You accepted the quote. Your booking is confirmed when the payment is.", tone: "is-wait" },
  booked: { name: "Booked", about: "Your screening is confirmed. We will contact you about the copy.", tone: "is-good" },
  completed: { name: "Finished", about: "Thank you for showing the film.", tone: "is-good" },
  declined: { name: "Not agreed", about: "We could not agree to this screening.", tone: "is-bad" },
  cancelled: { name: "Cancelled", about: "This request was cancelled.", tone: "" },
};

const EVENT: Record<string, string> = { received: "You sent the request", in_review: "We started checking it", quoted: "We sent a quote", accepted: "You accepted the quote", booked: "Booked", completed: "Finished", declined: "Not agreed", cancelled: "Cancelled" };

export default function RequestStatus({ start, accessKey, signedIn }: { start: ScreeningRequest; accessKey: string; signedIn: boolean }) {
  const [request, setRequest] = useState(start);
  const [sure, setSure] = useState(false);
  const [paying, setPaying] = useState(false);
  const { busy, problem, send } = useSend();
  const { me, say, signInAddress } = useSession();
  const path = usePathname();
  const router = useRouter();
  useEffect(() => setRequest(start), [start]);

  const state = REQUEST_STATE[request.status] ?? REQUEST_STATE.new;
  const here = accessKey ? `${path}?key=${encodeURIComponent(accessKey)}` : path;

  async function decide(decision: "accepted" | "cancelled") {
    const answer = await send<{ data: ScreeningRequest }>(`screening-requests/${request.reference}/decision`, "POST", { decision, key: accessKey || undefined });
    if (!answer) return;
    setRequest(answer.data);
    setSure(false);
    say(decision === "accepted" ? "Quote accepted." : "Request cancelled.");
    router.refresh();
  }

  return (
    <div className="film-body pt-0">
      <div>
        <p className={`pact-state fs-5 mb-2 ${state.tone}`}>{state.name}</p>
        <p className="measure">{state.about}</p>

        {request.quote && (
          <div className="pact-note mt-4">
            <h2 className="h3 mb-1">{request.quote.amount > 0 ? request.quote.label : "No fee"}</h2>
            {request.quote.terms && <p className="mb-0">{request.quote.terms}</p>}
            {request.quote.expires_on && ["quoted", "accepted"].includes(request.status) && <p className="note-facts">This quote stands until {day(request.quote.expires_on)}.</p>}
            <div className="note-actions">
              {request.can_accept && (
                <button type="button" className="btn btn-primary" disabled={busy} onClick={() => decide("accepted")}>
                  Accept this quote
                </button>
              )}
              {request.can_pay && (
                <button type="button" className="btn btn-primary" onClick={() => setPaying(true)}>
                  Pay {request.quote.label}
                </button>
              )}
              {request.status === "accepted" && !request.can_pay && !signedIn && (
                <>
                  <Link className="btn btn-primary" href={signInAddress(here)}>
                    Sign in to pay
                  </Link>
                  <span className="note-price">Use the email address you sent the request with.</span>
                </>
              )}
            </div>
            {request.status === "accepted" && !request.can_pay && signedIn && (
              <p className="note-facts">
                {me && !me.verified ? (
                  <>
                    Confirm your email address to pay. The link is in the message we sent to {me.email}, or <Link href="/account">ask for a new one</Link>.
                  </>
                ) : (
                  "This request was sent from another email address. Sign in with that address to pay."
                )}
              </p>
            )}
          </div>
        )}

        {problem && (
          <div className="mt-3">
            <Alert kind="bad" live>
              {problem}
            </Alert>
          </div>
        )}

        <h2 className="mt-5">What has happened</h2>
        <ul className="film-ways">
          {request.events.map((event, index) => (
            <li key={index}>
              <h3>{EVENT[event.event] ?? event.event}</h3>
              <p className="text-quiet">{day(event.at)}</p>
              {event.note && <p>{event.note}</p>}
            </li>
          ))}
        </ul>

        {["new", "in_review", "quoted", "accepted"].includes(request.status) && (
          <div className="mt-4">
            {sure ? (
              <div className="d-flex flex-wrap gap-3 align-items-center">
                <span>Cancel this request?</span>
                <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={() => decide("cancelled")}>
                  Yes, cancel it
                </button>
                <button type="button" className="btn btn-outline-light btn-sm" onClick={() => setSure(false)}>
                  Keep it
                </button>
              </div>
            ) : (
              <button type="button" className="btn btn-link" onClick={() => setSure(true)}>
                Cancel this request
              </button>
            )}
          </div>
        )}
      </div>
      <aside>
        <h2>Your screening</h2>
        <dl className="pact-facts">
          <dt>Film</dt>
          <dd>
            {request.film.slug ? (
              <Link className="iq-view-all" href={`/films/${request.film.slug}`}>
                {request.film.title}
              </Link>
            ) : (
              request.film.title
            )}
          </dd>
          <dt>When</dt>
          <dd>{request.ends_on && request.ends_on !== request.starts_on ? `${day(request.starts_on)} to ${day(request.ends_on)}` : day(request.starts_on)}</dd>
          <dt>Where</dt>
          <dd>{request.where}</dd>
          <dt>Audience</dt>
          <dd>{request.audience_size.toLocaleString("en")}</dd>
          {request.organisation && (
            <>
              <dt>Organisation</dt>
              <dd>{request.organisation}</dd>
            </>
          )}
        </dl>
      </aside>
      <CheckoutModal show={paying} onHide={() => setPaying(false)} purpose="screening" id={request.id} returnPath={path} done={{ text: "Your screening is booked. We will contact you about the copy.", label: "See the booking", href: path }} />
    </div>
  );
}
