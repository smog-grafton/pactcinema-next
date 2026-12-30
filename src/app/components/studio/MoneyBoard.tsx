"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useSession } from "@/ClientLayout";
import Alert from "@/components/Alert";
import Confirm from "@/components/Confirm";
import State from "@/components/State";
import { Choices, Input, Select, Send } from "@/components/form/Field";
import { useSend, values } from "@/components/form/useSend";
import { day, joined, money as amountOf } from "@/lib/format";
import type { Balance, Money } from "@/lib/studio-types";
import { PAYOUT_STATE } from "@/lib/studio-words";
import StudioHead from "./StudioHead";

type Props = { publisher: number; approved: boolean; money: Money; currencies: string[] };

export default function MoneyBoard({ publisher, approved, money, currencies }: Props) {
  const { terms, methods, payouts, by_film: films } = money;
  const balances = Object.entries(money.balances as Record<string, Balance>);
  const byFilm = [...new Set(films.map((row) => row.film))]
    .map((film) => ({ film, rows: films.filter((row) => row.film === film) }))
    .map(({ film, rows }) => ({ film, sales: rows.reduce((sum, row) => sum + row.sales, 0), earned: rows.map((row) => amountOf(row.currency, row.earned)) }))
    .sort((a, b) => b.sales - a.sales);

  return (
    <>
      <StudioHead title="Money" lead={`You receive ${terms.publisher_share}% of each sale after ${terms.cost_percent}% for payment and streaming. A sale can be taken out ${terms.hold_days} days after it was made.`}>
        <Link className="btn btn-outline-light" href="/studio/money/statement">
          See every sale
        </Link>
      </StudioHead>

      <section>
        <h2 className="main-title">Balance</h2>
        {balances.length ? (
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Currency</th>
                  <th scope="col" className="number">Ready to take out</th>
                  <th scope="col" className="number">On hold</th>
                  <th scope="col" className="number">Asked for</th>
                  <th scope="col" className="number">Paid to you</th>
                  <th scope="col" className="number">Earned so far</th>
                </tr>
              </thead>
              <tbody>
                {balances.map(([currency, balance]) => (
                  <tr key={currency}>
                    <td>{currency}</td>
                    <td className="number text-white">{amountOf(currency, balance.available)}</td>
                    <td className="number">{amountOf(currency, balance.held)}</td>
                    <td className="number">{amountOf(currency, balance.requested)}</td>
                    <td className="number">{amountOf(currency, balance.paid)}</td>
                    <td className="number">{amountOf(currency, balance.earned)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>Nothing has been sold yet. Each sale appears here within a minute of being paid.</p>
        )}
      </section>

      <Payout publisher={publisher} approved={approved} money={money} />
      <Accounts publisher={publisher} approved={approved} methods={methods} currencies={currencies} />

      {payouts.length > 0 && (
        <section>
          <h2 className="main-title">Payouts</h2>
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Asked on</th>
                  <th scope="col" className="number">Amount</th>
                  <th scope="col">State</th>
                  <th scope="col">Paid on</th>
                  <th scope="col">Reference</th>
                </tr>
              </thead>
              <tbody>
                {payouts.map((payout) => (
                  <tr key={payout.reference}>
                    <td className="text-nowrap">{day(payout.created_at, { month: "short" })}</td>
                    <td className="number text-white">{payout.amount}</td>
                    <td>
                      <State of={PAYOUT_STATE[payout.status] ?? [payout.status, ""]} />
                      {payout.note && <small className="d-block">{payout.note}</small>}
                    </td>
                    <td className="text-nowrap">{day(payout.paid_at, { month: "short" })}</td>
                    <td className="text-quiet">{payout.reference}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {films.length > 0 && (
        <section>
          <h2 className="main-title">Earned by each film</h2>
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Film</th>
                  <th scope="col" className="number">Sales</th>
                  <th scope="col" className="number">Your share</th>
                </tr>
              </thead>
              <tbody>
                {byFilm.map((row) => (
                  <tr key={row.film}>
                    <td className="text-white">{row.film}</td>
                    <td className="number">{row.sales}</td>
                    <td className="number">
                      {row.earned.map((amount) => (
                        <span key={amount} className="d-block">
                          {amount}
                        </span>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}

function Payout({ publisher, approved, money }: { publisher: number; approved: boolean; money: Money }) {
  const { say } = useSession();
  const router = useRouter();
  const { busy, problem, errors, send } = useSend();
  const { methods, terms } = money;
  const balances = money.balances as Record<string, Balance>;
  const [chosen, setChosen] = useState(() => (methods.find((method) => Number(balances[method.currency]?.available) > 0) ?? methods[0])?.id);
  const method = methods.find((each) => each.id === chosen) ?? methods[0];
  if (!approved || !method) return null;

  const { currency } = method;
  const available = Number(balances[currency]?.available ?? 0);
  const smallest = Number(terms.minimum_payout[currency] ?? 0);
  const enough = available > 0 && available >= smallest;

  async function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const answer = await send<{ data: { reference: string } }>(`studio/${publisher}/money/payouts`, "POST", { method_id: method.id, amount: values(event.currentTarget).amount });
    if (!answer) return;
    say(`Payout ${answer.data.reference} asked for.`);
    router.refresh();
  }

  return (
    <section>
      <h2 className="main-title">Take money out</h2>
      <form method="post" className="pact-form" onSubmit={ask} key={`${method.id}-${available}`}>
        {methods.length > 1 && (
          <Select label="To" name="method" value={method.id} onChange={(event) => setChosen(Number(event.target.value))}>
            {methods.map((each) => (
              <option key={each.id} value={each.id}>
                {each.label}, {each.currency}
              </option>
            ))}
          </Select>
        )}
        {enough ? (
          <>
            <Input label={`Amount in ${currency}`} name="amount" type="number" inputMode="decimal" min={smallest} max={available} step="any" defaultValue={available} help={`Up to ${amountOf(currency, available)}${methods.length === 1 ? `, to ${method.label}` : ""}. We check each payout by hand before it goes out.`} error={errors.amount ?? (Object.keys(errors).length ? undefined : problem)} />
            <div>
              <Send busy={busy}>Ask for this payout</Send>
            </div>
          </>
        ) : (
          <p className="mb-0">
            {amountOf(currency, available)} is ready to take out in {currency}. The smallest payout is {amountOf(currency, smallest)}, so it stays here until there is more.
          </p>
        )}
      </form>
    </section>
  );
}

function Accounts({ publisher, approved, methods, currencies }: { publisher: number; approved: boolean; methods: Money["methods"]; currencies: string[] }) {
  const { say } = useSession();
  const router = useRouter();
  const adding = useSend();
  const removing = useSend();
  const [type, setType] = useState("mobile_money");
  const [open, setOpen] = useState(false);
  const { errors } = adding;

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!(await adding.send(`studio/${publisher}/money/methods`, "POST", { ...values(event.currentTarget), type }))) return;
    say("Account added.");
    setOpen(false);
    router.refresh();
  }

  async function remove(id: number, label: string) {
    if (!(await removing.send(`studio/${publisher}/money/methods/${id}`, "DELETE"))) return;
    say(`${label} removed.`);
    router.refresh();
  }

  return (
    <section id="accounts">
      <h2 className="main-title">Where we send it</h2>
      {!approved && <p>You can add a bank or mobile money account once your publisher account is approved.</p>}
      {methods.length > 0 && (
        <ul className="studio-rows">
          {methods.map((method) => (
            <li key={method.id}>
              <strong>{method.label}</strong>
              <span>
                {method.type === "bank" ? "Bank" : "Mobile money"}, {method.currency}
              </span>
              {approved ? (
                <Confirm ask={`Remove ${method.label}?`} yes="Remove" busy={removing.busy} onYes={() => remove(method.id, method.label)}>
                  Remove
                </Confirm>
              ) : (
                <span />
              )}
            </li>
          ))}
        </ul>
      )}
      {removing.problem && (
        <Alert kind="bad" live>
          {removing.problem}
        </Alert>
      )}
      {approved && !methods.length && !open && <p>Add an account in each currency you want to be paid in{currencies.length ? `, for example ${joined(currencies.filter((code) => ["UGX", "KES", "USD"].includes(code)))}` : ""}.</p>}
      {approved && !open && (
        <button type="button" className="btn btn-outline-light" onClick={() => setOpen(true)}>
          Add an account
        </button>
      )}
      {approved && open && (
        <form method="post" className="pact-form add-box" onSubmit={add}>
          <h3>Add an account</h3>
          <Choices
            label="Kind of account"
            name="type"
            row
            value={type}
            onChange={setType}
            options={[
              { value: "mobile_money", name: "Mobile money" },
              { value: "bank", name: "Bank" },
            ]}
            error={errors.type}
          />
          <div className="pair">
            <Input label="Name on the account" name="account_name" maxLength={120} autoComplete="off" error={errors.account_name} />
            <Select label="Currency" name="currency" error={errors.currency}>
              {currencies.map((code) => (
                <option key={code}>{code}</option>
              ))}
            </Select>
          </div>
          {type === "mobile_money" ? (
            <div className="pair">
              <Input label="Network" name="network" maxLength={60} placeholder="MTN, Airtel, M-Pesa" autoComplete="off" error={errors.network} />
              <Input label="Phone number" name="phone" type="tel" maxLength={30} placeholder="+256" autoComplete="off" error={errors.phone} />
            </div>
          ) : (
            <>
              <div className="pair">
                <Input label="Bank" name="bank_name" maxLength={120} autoComplete="off" error={errors.bank_name} />
                <Input label="Account number or IBAN" name="account_number" maxLength={60} autoComplete="off" error={errors.account_number} />
              </div>
              <div className="pair">
                <Input label="Branch" name="branch" maxLength={120} autoComplete="off" optional error={errors.branch} />
                <Input label="SWIFT or BIC" name="swift" maxLength={20} autoComplete="off" optional error={errors.swift} />
              </div>
            </>
          )}
          {adding.problem && !Object.keys(errors).length && (
            <Alert kind="bad" live>
              {adding.problem}
            </Alert>
          )}
          <div className="d-flex gap-3">
            <Send busy={adding.busy}>Add account</Send>
            <button type="button" className="btn btn-outline-light" onClick={() => setOpen(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
