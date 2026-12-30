"use client";

import { useState, type FormEvent } from "react";
import { useSession } from "@/ClientLayout";
import Alert from "@/components/Alert";
import State from "@/components/State";
import Checks from "@/components/form/Checks";
import { Choices, Input, Select, Send, Text } from "@/components/form/Field";
import Picks from "@/components/form/Picks";
import Prices, { asNumbers } from "@/components/form/Prices";
import { useSend } from "@/components/form/useSend";
import { day, joined, money } from "@/lib/format";
import type { StudioFilm, StudioOffer, Use } from "@/lib/studio-types";
import { TERMS_STATE, USE } from "@/lib/studio-words";
import type { Place, SiteConfig } from "@/lib/types";
import type { Part } from "./FilmEditor";

type Props = Part & { currencies: string[]; countries: Place[]; terms: SiteConfig["terms"] };

const lower = (use: Use) => USE[use].name.toLowerCase();

export default function FilmTerms(props: Props) {
  const { film, edits } = props;
  const waiting = film.agreements.some((agreement) => agreement.state === "draft");
  const [open, setOpen] = useState(!film.agreements.length);

  return (
    <section id="terms">
      <h2 className="main-title">Terms</h2>
      <p className="measure">Where the film may be shown, how, and until when. Nothing opens until we have agreed to it, and nothing opens outside it.</p>

      {film.agreements.length > 0 && (
        <ul className="cut-list">
          {film.agreements.map((agreement) => (
            <li key={agreement.reference}>
              <div className="cut-head">
                <strong>{joined(agreement.uses.map((use, index) => (index ? lower(use) : USE[use].name)))}</strong>
                <State of={TERMS_STATE[agreement.state] ?? [agreement.state, ""]} />
              </div>
              <p>
                {agreement.territory}. {agreement.starts_at ? `From ${day(agreement.starts_at)}` : "From the day we agree"}
                {agreement.ends_at ? ` until ${day(agreement.ends_at)}` : ", with no end date"}.{agreement.protects_rentals && " People who already paid may finish watching after it ends."} <span className="text-nowrap">Reference {agreement.reference}.</span>
              </p>
            </li>
          ))}
        </ul>
      )}

      <Offers {...props} />

      {edits && waiting && <Alert kind="wait">We are reading the terms you sent. You can send new ones after we reply.</Alert>}
      {edits && !waiting && film.state !== "withdrawn" && !open && (
        <button type="button" className="btn btn-outline-light" onClick={() => setOpen(true)}>
          Propose new terms
        </button>
      )}
      {edits && !waiting && film.state !== "withdrawn" && open && <Propose {...props} onDone={() => setOpen(false)} />}
    </section>
  );
}

function Offers({ film, setFilm, address, edits }: Props) {
  const { say } = useSession();
  const { busy, problem, send } = useSend();
  const offers = film.offers.filter((offer) => offer.state === "active" || offer.state === "paused");
  if (!offers.length) return null;

  async function change(offer: StudioOffer) {
    const state = offer.state === "active" ? "paused" : "active";
    const answer = await send<{ data: StudioFilm }>(`${address}/offers/${offer.id}`, "PATCH", { state });
    if (answer) {
      setFilm(answer.data);
      say(state === "paused" ? `${USE[offer.type].name} is paused.` : `${USE[offer.type].name} is open again.`);
    }
  }

  return (
    <>
      <h3>On offer</h3>
      <ul className="cut-list">
        {offers.map((offer) => {
          const prices = Object.entries(offer.prices ?? {});
          return (
            <li key={offer.id}>
              <div className="cut-head">
                <strong>{USE[offer.type].name}</strong>
                <State of={TERMS_STATE[offer.state]} />
                {edits && (
                  <button type="button" className="btn btn-outline-light btn-sm ms-auto" aria-disabled={busy} onClick={() => change(offer)}>
                    {offer.state === "active" ? "Pause" : "Open again"}
                    <span className="visually-hidden"> {lower(offer.type)}</span>
                  </button>
                )}
              </div>
              <p>
                {prices.length > 0 && `${joined(prices.map(([currency, amount]) => money(currency, amount)))} for ${offer.hours} hours. `}
                {offer.territory}.
              </p>
            </li>
          );
        })}
      </ul>
      <p className="text-quiet">Pausing stops new sales and requests at once. People who already paid keep what they paid for.</p>
      {problem && (
        <p className="invalid-feedback" role="alert">
          {problem}
        </p>
      )}
    </>
  );
}

function Propose({ film, setFilm, address, currencies, countries, terms, onDone }: Props & { onDone: () => void }) {
  const { say } = useSession();
  const { busy, problem, errors, send } = useSend();
  const [uses, setUses] = useState<Use[]>(["rental"]);
  const [mode, setMode] = useState("worldwide");
  const [places, setPlaces] = useState<string[]>([]);
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [sure, setSure] = useState(false);
  const rents = uses.includes("rental");
  const today = new Date().toISOString().slice(0, 10);
  const share = ((100 - terms.cost_percent) / 100) * (terms.publisher_share / 100);
  const yours = Object.entries(asNumbers(prices)).map(([currency, amount]) => money(currency, amount * share));

  async function propose(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const given = new FormData(event.currentTarget);
    const text = (name: string) => String(given.get(name) ?? "").trim() || null;
    const answer = await send<{ data: StudioFilm }>(`${address}/rights`, "POST", {
      uses,
      territory_mode: mode,
      ...(mode === "worldwide" ? {} : { territories: places }),
      starts_at: text("starts_at"),
      ends_at: text("ends_at"),
      protects_rentals: given.get("protects_rentals") === "on",
      ...(rents ? { prices: asNumbers(prices), rental_hours: Number(given.get("rental_hours")) } : {}),
      ...(uses.includes("free") ? { funded_by: text("funded_by") } : {}),
      notes: text("notes"),
      confirm: sure,
    });
    if (!answer) return;
    setFilm(answer.data);
    onDone();
    say("Terms sent.");
  }

  return (
    <form method="post" className="pact-form add-box" onSubmit={propose}>
      <h3>{film.agreements.length ? "Propose new terms" : "Your terms"}</h3>
      <Checks label="How may people see it?" options={(Object.keys(USE) as Use[]).map((use) => ({ value: use, ...USE[use] }))} value={uses} onChange={setUses} error={errors.uses} />

      {rents && (
        <>
          <Prices label="Rental price" help="Leave a currency empty and we do not sell in it." currencies={currencies} value={prices} onChange={setPrices} error={errors.prices} />
          <p className="form-text mt-n2" aria-live="polite">
            {yours.length ? `You receive ${joined(yours)} from each rental with our starting terms.` : "Type a price to see what you would receive from it."}
          </p>
          <Select label="Time to watch, from the first play" name="rental_hours" defaultValue="48" error={errors.rental_hours}>
            <option value="24">24 hours</option>
            <option value="48">48 hours</option>
            <option value="72">3 days</option>
            <option value="168">7 days</option>
          </Select>
        </>
      )}
      {uses.includes("free") && <Input label="Who pays for free viewing" name="funded_by" maxLength={190} optional help="Named beside the film, for example a foundation." error={errors.funded_by} />}

      <Choices
        label="Where"
        name="territory_mode"
        value={mode}
        onChange={setMode}
        options={[
          { value: "worldwide", name: "Everywhere" },
          { value: "include", name: "Only in some countries" },
          { value: "exclude", name: "Everywhere except some countries", about: "For example where another company holds the rights, or where it would put someone at risk." },
        ]}
        error={errors.territory_mode}
      />
      {mode !== "worldwide" && <Picks label={mode === "include" ? "Open in" : "Closed in"} options={countries} value={places} onChange={setPlaces} max={249} error={errors.territories} />}

      <div className="pair">
        <Input label="From" name="starts_at" type="date" optional help="Empty means from the day we agree." error={errors.starts_at} />
        <Input label="Until" name="ends_at" type="date" min={today} optional help="Empty means no end date." error={errors.ends_at} />
      </div>
      {rents && (
        <label className="form-check">
          <input type="checkbox" className="form-check-input" name="protects_rentals" defaultChecked />
          <span>
            <strong>Let people finish what they paid for</strong>
            <small>A rental bought just before the end date can still be watched after it.</small>
          </span>
        </label>
      )}
      <Text label="Anything we should know" name="notes" rows={3} maxLength={3000} optional help="Other holders of rights, music, earlier sales." error={errors.notes} />
      <label className="form-check">
        <input type="checkbox" className="form-check-input" checked={sure} onChange={(event) => setSure(event.target.checked)} required />
        <span>
          <strong>I may give these rights</strong>
          <small>I hold them, or I have written permission from whoever does.</small>
        </span>
      </label>
      {errors.confirm && <div className="invalid-feedback">{errors.confirm}</div>}
      {problem && (
        <Alert kind="bad" live>
          {problem}
        </Alert>
      )}
      <div className="d-flex flex-wrap gap-3">
        <Send busy={busy}>Send terms</Send>
        {film.agreements.length > 0 && (
          <button type="button" className="btn btn-outline-light" onClick={onDone}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
