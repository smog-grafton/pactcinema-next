"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Modal } from "react-bootstrap";
import { useSession } from "@/ClientLayout";
import Alert from "@/components/Alert";
import Loader from "@/components/Loader";
import When from "@/components/When";
import { CallError, call, message } from "@/lib/client";
import { localCurrency, span } from "@/lib/format";
import type { Gateway, MobileMoney, PayMethod, Payment, Quote } from "@/lib/types";
import PayMarks from "./PayMarks";
import PaymentStatus from "./PaymentStatus";

type Props = {
  show: boolean;
  onHide: () => void;
  purpose: Quote["purpose"];
  id: number;
  /** Where to come back to if the payment company sends the person to another site first. */
  returnPath: string;
  done: { text: string; label: string; href: string };
};

const METHODS: Record<PayMethod, string> = { mobile_money: "Mobile money", card: "Card", bank: "Bank transfer" };

/** The network a number most likely belongs to, from its first digits. The longest match wins. */
function guessNetwork(phone: string, mobile: MobileMoney | undefined) {
  if (!mobile) return undefined;
  const digits = phone.replace(/\D/g, "").replace(/^00/, "");
  const local = digits.startsWith(mobile.code) ? digits.slice(mobile.code.length) : digits.replace(/^0/, "");
  return mobile.networks
    .flatMap((network) => network.prefixes.map((prefix) => ({ network, prefix })))
    .filter(({ prefix }) => local.startsWith(prefix))
    .sort((a, b) => b.prefix.length - a.prefix.length)[0]?.network;
}

const TITLES = { rental: "Rent this film", pass: "Buy a festival pass", screening: "Pay for your screening" };

function WhatYouGet({ quote }: { quote: Quote }) {
  const { promise } = quote;
  if (quote.purpose === "rental")
    return (
      <ul className="pay-promise">
        <li>
          Watch as often as you like for <strong>{promise.rental_hours} hours</strong>. The clock starts when you first press play.
        </li>
        {promise.start_by && (
          <li>
            Press play by <When iso={promise.start_by} />.
          </li>
        )}
        <li>If the film is withdrawn before you finish, we refund you.</li>
      </ul>
    );
  if (quote.purpose === "pass")
    return (
      <ul className="pay-promise">
        <li>
          Opens every film marked “In the pass”, {promise.starts_at && promise.ends_at ? span(promise.starts_at, promise.ends_at) : "while the edition runs"}.
        </li>
        <li>The pass closes with the edition. Films can still be rented one by one where that is offered.</li>
      </ul>
    );
  return (
    <ul className="pay-promise">
      <li>This books your screening. It does not open the film in the player. We arrange the screening copy with you.</li>
      {promise.quote_terms && <li>{promise.quote_terms}</li>}
    </ul>
  );
}

export default function CheckoutModal({ show, onHide, purpose, id, returnPath, done }: Props) {
  const { country } = useSession();
  const router = useRouter();
  const path = usePathname();
  const [paid, setPaid] = useState(false);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [problem, setProblem] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [currency, setCurrency] = useState("");
  const [method, setMethod] = useState<PayMethod | "">("");
  const [gatewaySlug, setGatewaySlug] = useState("");
  const [phone, setPhone] = useState("");
  const [network, setNetwork] = useState("");
  // One key for one attempt. Sending it twice can never charge twice.
  const attempt = useRef("");

  useEffect(() => {
    if (!show) return;
    setPaid(false);
    setPayment(null);
    setProblem("");
    setQuote(null);
    const stop = new AbortController();
    call<{ data: Quote }>(`checkout/quote?purpose=${purpose}&id=${id}`, { signal: stop.signal })
      .then(({ data }) => {
        setQuote(data);
        setCurrency(localCurrency(Object.keys(data.prices), country));
      })
      .catch((error) => error.name !== "AbortError" && setProblem(message(error)));
    return () => stop.abort();
  }, [show, purpose, id, country]);

  const usable = useMemo(() => quote?.gateways.filter((gateway) => gateway.currencies.includes(currency)) ?? [], [quote, currency]);
  const methods = useMemo(() => (Object.keys(METHODS) as PayMethod[]).filter((name) => usable.some((gateway) => gateway.methods.includes(name))), [usable]);
  const chosenMethod = method && methods.includes(method) ? method : methods[0];
  const providers = usable.filter((gateway) => gateway.methods.includes(chosenMethod));
  const gateway: Gateway | undefined = providers.find((item) => item.slug === gatewaySlug) ?? providers[0];
  const mobile = quote?.mobile[currency];
  const guessed = chosenMethod === "mobile_money" ? guessNetwork(phone, mobile) : undefined;
  const reached = (chosenMethod === "mobile_money" && gateway?.marks[currency]?.mobile_money) || [];
  const networks = gateway?.asks_network ? (mobile?.networks.filter((item) => reached.includes(item.id)) ?? []) : [];
  // A choice made by hand stands. People keep their number when they change network.
  const chosenNetwork = [network, guessed?.id].find((id) => networks.some((item) => item.id === id)) ?? "";
  const marks = (name: PayMethod) => (name === "bank" ? ["bank-transfer"] : [...new Set(usable.filter((item) => item.methods.includes(name)).flatMap((item) => item.marks[currency]?.[name] ?? []))]);

  // Any change makes it a new attempt.
  useEffect(() => {
    attempt.current = crypto.randomUUID();
  }, [currency, chosenMethod, gateway?.slug, phone, chosenNetwork, show]);

  async function pay(event: FormEvent) {
    event.preventDefault();
    if (!quote || !gateway) return;
    const wrong: Record<string, string> = {};
    if (chosenMethod === "mobile_money" && phone.replace(/\D/g, "").length < 9) wrong.phone = "Enter the full number, with its country code if it is from another country.";
    if (networks.length && !chosenNetwork) wrong.network = "Choose the network for this number.";
    setErrors(wrong);
    if (Object.keys(wrong).length) return;

    setBusy(true);
    setProblem("");
    try {
      const { data } = await call<{ data: Payment }>("payments", {
        method: "POST",
        body: {
          purpose,
          id,
          gateway: gateway.slug,
          method: chosenMethod,
          currency,
          phone: chosenMethod === "mobile_money" ? phone : undefined,
          network: chosenNetwork || undefined,
          return_path: returnPath,
          idempotency_key: attempt.current,
          expected_amount: quote.prices[currency].amount,
        },
      });
      if (data.redirect_url && data.status !== "failed") {
        window.location.assign(data.redirect_url);
        return; // keep the button busy until the other site opens
      }
      setPayment(data);
    } catch (error) {
      if (error instanceof CallError && error.errors.phone) setErrors({ phone: error.errors.phone[0] });
      else setProblem(message(error));
    }
    setBusy(false);
  }

  const retry = useCallback(() => {
    attempt.current = crypto.randomUUID();
    setPayment(null);
  }, []);

  // The page behind changes once this is paid, and the button that opened this window goes with it.
  // So it is refreshed on closing, not before the person has read the confirmation.
  function close() {
    onHide();
    if (paid) router.refresh();
  }

  function finish() {
    const [address, place] = done.href.split("#");
    close();
    if (address !== path) router.push(done.href);
    else if (place) document.getElementById(place)?.scrollIntoView();
  }

  const price = quote?.prices[currency]?.label;

  return (
    <Modal show={show} onHide={close} centered aria-labelledby="checkout-title" backdrop={busy ? "static" : true} dialogClassName="checkout">
      <Modal.Header closeButton closeVariant="white">
        <div>
          <Modal.Title as="h2" id="checkout-title">
            {TITLES[purpose]}
          </Modal.Title>
          {quote && <p className="mb-0">{quote.title}</p>}
        </div>
      </Modal.Header>
      <Modal.Body>
        {payment ? (
          <PaymentStatus start={payment} onRetry={retry} onOpen={() => setPaid(true)}>
            {() => (
              <div className="pay-state">
                <h3>Paid</h3>
                <p>{done.text} We emailed you a receipt.</p>
                <button type="button" className="btn btn-primary" onClick={finish}>
                  {done.label}
                </button>
              </div>
            )}
          </PaymentStatus>
        ) : !quote ? (
          problem ? (
            <Alert kind="bad" live>
              {problem}
            </Alert>
          ) : (
            <Loader label="Getting the price" />
          )
        ) : quote.gateways.length === 0 ? (
          <Alert kind="wait">We cannot take payments right now. Try again later, or write to us and we will tell you when it is back.</Alert>
        ) : (
          <form method="post" onSubmit={pay} noValidate>
            <div className="pay-price">
              <strong>{price}</strong>
              {Object.keys(quote.prices).length > 1 && (
                <label>
                  <span className="visually-hidden">Currency</span>
                  <select className="form-select" value={currency} onChange={(event) => setCurrency(event.target.value)}>
                    {Object.keys(quote.prices).map((code) => (
                      <option key={code}>{code}</option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            <WhatYouGet quote={quote} />

            {methods.length === 0 ? (
              <Alert kind="wait">There is no way to pay in {currency} yet. Choose another currency.</Alert>
            ) : (
              <>
                <fieldset className="mb-4">
                  <legend>How do you want to pay?</legend>
                  <div className="pact-choices">
                    {methods.map((name) => (
                      <label key={name}>
                        <input type="radio" name="method" checked={chosenMethod === name} onChange={() => setMethod(name)} />
                        <strong>{METHODS[name]}</strong>
                        <PayMarks names={marks(name)} />
                      </label>
                    ))}
                  </div>
                </fieldset>
                {providers.length > 1 && (
                  <fieldset className="mb-4">
                    <legend>Pay through</legend>
                    <div className="pact-choices">
                      {providers.map((item) => (
                        <label key={item.slug}>
                          <input type="radio" name="gateway" checked={gateway?.slug === item.slug} onChange={() => setGatewaySlug(item.slug)} />
                          <span>
                            <strong>{item.provider}</strong>
                            {item.help && <small>{item.help}</small>}
                          </span>
                          {item.logo && (
                            <span className="pay-marks">
                              {/* eslint-disable-next-line @next/next/no-img-element -- a small logo gains nothing from the image service */}
                              <img src={item.logo} alt="" height={25} />
                            </span>
                          )}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}
                {networks.length > 0 && (
                  <fieldset className="mb-4">
                    <legend>Network</legend>
                    <div className="pact-choices is-row">
                      {networks.map(({ id: code, name }) => (
                        <label key={code}>
                          <input type="radio" name="network" checked={chosenNetwork === code} onChange={() => setNetwork(code)} />
                          <strong>{name}</strong>
                          <PayMarks names={[code]} quiet />
                        </label>
                      ))}
                    </div>
                    {errors.network && <div className="invalid-feedback">{errors.network}</div>}
                  </fieldset>
                )}
                {chosenMethod === "mobile_money" && (
                  <div className="mb-4">
                    <label className="form-label" htmlFor="pay-phone">
                      Mobile money number
                    </label>
                    <div className="pay-phone">
                      <input
                        id="pay-phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        className="form-control"
                        value={phone}
                        placeholder={mobile && `+${mobile.code}`}
                        onChange={(event) => setPhone(event.target.value)}
                        aria-invalid={!!errors.phone}
                        aria-describedby="pay-phone-help"
                      />
                      {guessed && <PayMarks names={[guessed.id]} quiet />}
                    </div>
                    <div id="pay-phone-help" className={errors.phone ? "invalid-feedback" : "form-text"}>
                      {errors.phone ?? (guessed && !reached.includes(guessed.id) ? `This looks like a number from ${guessed.name}, which cannot be used here. Try another number.` : "You will approve the payment on this phone.")}
                    </div>
                  </div>
                )}
                {providers.length === 1 && gateway?.help && <p className="text-quiet">{gateway.help}</p>}
                {problem && (
                  <div className="mb-3">
                    <Alert kind="bad" live>
                      {problem}
                    </Alert>
                  </div>
                )}
                <button className={`btn btn-primary w-100 ${busy ? "is-busy" : ""}`} disabled={busy}>
                  {busy ? <Loader label="Starting the payment" /> : chosenMethod === "bank" ? `Show how to send ${price}` : `Pay ${price}`}
                </button>
                {gateway?.leaves.includes(chosenMethod) && (
                  <p className="text-quiet mt-3 mb-0">
                    You finish on {gateway.provider}’s own page and come back here. {chosenMethod === "card" && "Your card number never reaches PactCinema."}
                  </p>
                )}
              </>
            )}
          </form>
        )}
      </Modal.Body>
    </Modal>
  );
}
