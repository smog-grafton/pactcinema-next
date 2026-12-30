"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Payment } from "@/lib/types";
import PaymentStatus from "./PaymentStatus";

const OPENED: Record<string, { text: string; label: string }> = {
  rental: { text: "The film is in your library. Your time starts when you press play.", label: "Go to the film" },
  pass: { text: "Your pass is in your library.", label: "See the programme" },
  screening: { text: "Your screening is booked. We will contact you about the copy.", label: "See the booking" },
};

type Props = {
  payment: Payment;
  /** The payment page says the person turned back. Our own server still has the last word. */
  left: boolean;
};

export default function PaymentReturn({ payment, left }: Props) {
  const router = useRouter();
  const [waits, setWaits] = useState(!left);
  const back = payment.return_path?.startsWith("/") && !payment.return_path.startsWith("//") ? payment.return_path : "/library";
  if (!waits && !payment.open && ["pending", "processing"].includes(payment.status))
    return (
      <div className="pay-state">
        <h3>You came back without paying</h3>
        <p>Nothing was taken, and nothing is waiting for you to approve.</p>
        <div className="d-flex flex-wrap gap-3">
          <Link className="btn btn-primary" href={back}>
            Go back and try again
          </Link>
          <button type="button" className="btn btn-outline-light" onClick={() => setWaits(true)}>
            I did pay
          </button>
        </div>
      </div>
    );
  return (
    <PaymentStatus start={payment} onRetry={() => router.push(back)}>
      {(paid) => {
        const opened = OPENED[paid.purpose] ?? { text: "", label: "Continue" };
        return (
          <div className="pay-state">
            <h3>Paid</h3>
            <p>{opened.text} We emailed you a receipt.</p>
            <div className="d-flex flex-wrap gap-3">
              <Link className="btn btn-primary" href={back}>
                {opened.label}
              </Link>
              <Link className="btn btn-outline-light" href="/library">
                Library
              </Link>
            </div>
          </div>
        );
      }}
    </PaymentStatus>
  );
}
