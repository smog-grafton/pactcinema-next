"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useSession } from "@/ClientLayout";
import Alert from "@/components/Alert";
import Pager from "@/components/Pager";
import { Input, Send } from "@/components/form/Field";
import { useSend, values } from "@/components/form/useSend";
import { day } from "@/lib/format";
import { forget } from "@/lib/progress";
import type { Me, Page, Payment } from "@/lib/types";

const STATE: Record<string, [string, string]> = {
  successful: ["Paid", "is-good"],
  pending: ["Waiting", "is-wait"],
  processing: ["Waiting", "is-wait"],
  failed: ["Not paid", "is-bad"],
  refunded: ["Refunded", ""],
};

export default function AccountForms({ user, payments }: { user: Me; payments: Page<Payment> }) {
  const { say, setMe } = useSession();
  const router = useRouter();
  const name = useSend();
  const password = useSend();
  const confirm = useSend();
  const close = useSend();
  const [closing, setClosing] = useState(false);

  async function saveName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const answer = await name.send<{ data: Me }>("me", "PATCH", values(event.currentTarget));
    if (answer) {
      setMe(answer.data);
      say("Name saved.");
    }
  }

  async function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (await password.send("me", "PATCH", values(form))) {
      form.reset();
      say("Password changed. Other devices were signed out.");
    }
  }

  async function closeAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!(await close.send("me", "DELETE", values(event.currentTarget)))) return;
    forget();
    await fetch("/api/session", { method: "DELETE" });
    setMe(null);
    say("Your account is closed.");
    router.replace("/");
    router.refresh();
  }

  return (
    <div className="account">
      {!user.verified && (
        <Alert kind="wait">
          Confirm your email so receipts and quotes reach you. The link is in the message we sent to {user.email}.{" "}
          <button type="button" className="btn btn-link p-0 align-baseline" disabled={confirm.busy} onClick={async () => (await confirm.send("auth/verification", "POST")) && say("We sent you a new link.")}>
            Send it again
          </button>
          {confirm.problem && <p>{confirm.problem}</p>}
        </Alert>
      )}

      <section id="payments">
        <h2 className="main-title">Payments</h2>
        {payments.data.length ? (
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">For</th>
                  <th scope="col" className="number">Amount</th>
                  <th scope="col">State</th>
                  <th scope="col">Reference</th>
                </tr>
              </thead>
              <tbody>
                {payments.data.map((payment) => {
                  const [text, tone] = STATE[payment.status] ?? [payment.status, ""];
                  return (
                    <tr key={payment.reference}>
                      <td className="text-nowrap">{day(payment.created_at, { month: "short" })}</td>
                      <td>{payment.title}</td>
                      <td className="number">{payment.amount}</td>
                      <td>
                        <span className={`pact-state ${tone}`}>{text}</span>
                      </td>
                      <td>
                        {tone === "is-wait" ? (
                          <Link className="iq-view-all" href={`/payment/callback?ref=${payment.reference}`}>
                            Check {payment.reference}
                          </Link>
                        ) : (
                          <span className="text-quiet">{payment.reference}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-2">You have not paid for anything yet.</p>
        )}
        <Pager page={payments.meta.page} pages={payments.meta.pages} address={(to) => `/account?page=${to}#payments`} />
      </section>

      <section>
        <h2 className="main-title mb-3">Your name</h2>
        <form method="post" className="pact-form" onSubmit={saveName}>
          <Input label="Name" name="name" autoComplete="name" defaultValue={user.name} maxLength={120} error={name.errors.name ?? name.problem} />
          <div>
            <Send busy={name.busy}>Save name</Send>
          </div>
        </form>
      </section>

      <section>
        <h2 className="main-title mb-3">Password</h2>
        <form method="post" className="pact-form" onSubmit={savePassword}>
          <input type="hidden" autoComplete="username" value={user.email} readOnly />
          <Input label="Current password" name="current_password" type="password" autoComplete="current-password" error={password.errors.current_password} />
          <Input label="New password" name="password" type="password" autoComplete="new-password" minLength={10} help="At least 10 characters." error={password.errors.password} />
          {password.problem && !Object.keys(password.errors).length && <Alert kind="bad" live>{password.problem}</Alert>}
          <div>
            <Send busy={password.busy}>Change password</Send>
          </div>
        </form>
      </section>

      <section>
        <h2 className="main-title mb-2">What we keep</h2>
        <p className="measure">We count plays per film, never per person. Your place in each film is stored in this browser only.</p>
        <button
          type="button"
          className="btn btn-outline-light"
          onClick={() => {
            forget();
            say("Your places in films were cleared from this browser.");
          }}
        >
          Clear my places in films
        </button>
      </section>

      <section>
        <h2 className="main-title mb-2">Close your account</h2>
        <p className="measure">This removes your name, email, saved films and access to anything you rented. Payment records stay, without your name, so the accounts of the filmmakers you paid remain correct.</p>
        {closing ? (
          <form method="post" className="pact-form" onSubmit={closeAccount}>
            <Input label="Your password" name="password" type="password" autoComplete="current-password" error={close.errors.password ?? close.problem} />
            <div className="d-flex gap-3">
              <Send busy={close.busy} className="btn-danger">Close my account</Send>
              <button type="button" className="btn btn-outline-light" onClick={() => setClosing(false)}>
                Keep it
              </button>
            </div>
          </form>
        ) : (
          <button type="button" className="btn btn-outline-light" onClick={() => setClosing(true)}>
            Close my account
          </button>
        )}
      </section>
    </div>
  );
}
