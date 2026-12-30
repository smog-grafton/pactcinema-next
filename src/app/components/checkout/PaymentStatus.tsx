"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import Alert from "@/components/Alert";
import Loader from "@/components/Loader";
import { call, message } from "@/lib/client";
import type { Payment } from "@/lib/types";
import PayMarks from "./PayMarks";

const EVERY = 2500;
const GIVE_UP = 5 * 60 * 1000;

type Props = { start: Payment; onOpen?: (payment: Payment) => void; onRetry?: () => void; children: (payment: Payment) => React.ReactNode };

/**
 * Follows one payment until it is settled. The answer always comes from our own
 * server, never from what the payment company put in the address bar.
 */
export default function PaymentStatus({ start, onOpen, onRetry, children }: Props) {
  const [payment, setPayment] = useState(start);
  const [watching, setWatching] = useState(true);
  const [problem, setProblem] = useState("");
  const [sending, setSending] = useState(false);
  const told = useRef(false);

  const { reference } = payment;
  const settled = payment.open || ["failed", "refunded", "expired", "cancelled"].includes(payment.status);
  const waits = !settled && !payment.manual;

  const look = useCallback(async () => {
    try {
      setPayment((await call<{ data: Payment }>(`payments/${reference}`)).data);
      setProblem("");
    } catch (error) {
      setProblem(message(error));
    }
  }, [reference]);

  useEffect(() => {
    if (!waits || !watching) return;
    const began = Date.now();
    let timer: ReturnType<typeof setTimeout>;
    const next = async () => {
      if (document.visibilityState === "visible") await look();
      if (Date.now() - began > GIVE_UP) setWatching(false);
      else timer = setTimeout(next, EVERY);
    };
    timer = setTimeout(next, EVERY);
    return () => clearTimeout(timer);
  }, [waits, watching, look]);

  useEffect(() => {
    if (payment.open && !told.current) {
      told.current = true;
      onOpen?.(payment);
    }
  }, [payment, onOpen]);

  async function sendReceipt(file: File | undefined) {
    if (!file) return;
    setSending(true);
    setProblem("");
    const body = new FormData();
    body.append("file", file);
    try {
      setPayment((await call<{ data: Payment }>(`payments/${reference}/proof`, { method: "POST", body })).data);
    } catch (error) {
      setProblem(message(error));
    } finally {
      setSending(false);
    }
  }

  if (payment.open) return <>{children(payment)}</>;

  if (settled)
    return (
      <div className="pay-state">
        <h3>{payment.status === "refunded" ? "This payment was refunded" : "The payment did not go through"}</h3>
        <p>
          {(payment.failure ?? "The payment company did not complete it").replace(/\.?$/, ".")} {payment.status !== "refunded" && "You have not been charged."}
        </p>
        {onRetry && payment.status !== "refunded" && (
          <button type="button" className="btn btn-primary" onClick={onRetry}>
            Try again
          </button>
        )}
      </div>
    );

  if (payment.manual) {
    const { details } = payment.manual;
    return (
      <div className="pay-state">
        <h3>{payment.manual.receipt_sent ? "We are checking your receipt" : `Send ${payment.amount}`}</h3>
        <p>{payment.manual.receipt_sent ? "Somebody on our team confirms it by hand. We will email you when it is open." : payment.manual.instructions}</p>
        {details.length > 0 && (
          <dl className="pact-facts mb-3">
            {details.map(({ label, value }) => (
              <Fragment key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </Fragment>
            ))}
            <dt>Your reference</dt>
            <dd>{payment.reference}</dd>
          </dl>
        )}
        <label className="form-label" htmlFor="receipt">
          {payment.manual.receipt_sent ? "Send a different receipt" : "Receipt"}
        </label>
        <input id="receipt" type="file" className="form-control" accept="image/png,image/jpeg,image/webp,application/pdf" disabled={sending} onChange={(event) => sendReceipt(event.target.files?.[0])} />
        <div className="form-text">A photo or PDF, up to 8 MB.</div>
        {problem && <div className="invalid-feedback">{problem}</div>}
      </div>
    );
  }

  const late = payment.slow || !watching;
  return (
    <div className="pay-state" aria-live="polite">
      {payment.mark && <PayMarks names={[payment.mark]} large />}
      <h3>{late ? "Still waiting for an answer" : payment.method === "mobile_money" ? "Check your phone" : "Confirming your payment"}</h3>
      <p>
        {late
          ? "The payment company has not answered yet. If you approved it, do not pay again: we keep checking and it will open by itself. You can close this window."
          : payment.method === "mobile_money"
            ? `Approve ${payment.amount} on ${payment.phone ?? "your phone"} with your PIN. Keep this window open.`
            : `We are waiting for ${payment.provider} to confirm ${payment.amount}.`}
      </p>
      {watching ? (
        <Loader label="Waiting for confirmation" />
      ) : (
        <button
          type="button"
          className="btn btn-outline-light"
          onClick={() => {
            setWatching(true);
            look();
          }}
        >
          Check again
        </button>
      )}
      <p className="text-quiet small mt-3 mb-0">Reference {payment.reference}</p>
      {problem && <Alert kind="bad">{problem}</Alert>}
    </div>
  );
}
