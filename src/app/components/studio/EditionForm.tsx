"use client";

import { useState, type FormEvent } from "react";
import { useSession } from "@/ClientLayout";
import Alert from "@/components/Alert";
import { Input, Send, Text } from "@/components/form/Field";
import Prices, { asNumbers, asText } from "@/components/form/Prices";
import { useGo } from "@/components/form/useGo";
import { useSend } from "@/components/form/useSend";
import type { StudioEdition } from "@/lib/studio-types";

type Props = { address: string; edition?: StudioEdition; currencies: string[]; locked?: boolean; onSaved?: (edition: StudioEdition) => void };

/** Everything the server needs to save an edition. It replaces what was there, so nothing may be left out. */
export const editionBody = (edition: StudioEdition) => ({
  name: edition.name,
  year: edition.year,
  theme: edition.theme,
  description: edition.description,
  starts_at: edition.starts_at,
  ends_at: edition.ends_at,
  pass_enabled: edition.pass_enabled,
  pass_prices: asNumbers(asText(edition.pass_prices)),
  pass_note: edition.pass_note,
});

const dateOf = (iso: string | null | undefined) => iso?.slice(0, 10) ?? "";

export default function EditionForm({ address, edition, currencies, locked = false, onSaved }: Props) {
  const { say } = useSession();
  const { going, go } = useGo();
  const { busy, problem, errors, send } = useSend();
  const [sells, setSells] = useState(edition?.pass_enabled ?? false);
  const [prices, setPrices] = useState(() => asText(edition?.pass_prices));

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (going) return;
    const given = new FormData(event.currentTarget);
    const text = (name: string) => String(given.get(name) ?? "").trim() || null;
    // An untouched date keeps its exact hour. A new one counts as the whole day.
    const date = (name: "starts_at" | "ends_at") => (edition && text(name) === dateOf(edition[name]) ? edition[name] : text(name));
    const answer = await send<{ data: StudioEdition }>(address, edition ? "PATCH" : "POST", {
      name: text("name"),
      year: text("year"),
      theme: text("theme"),
      description: text("description"),
      starts_at: date("starts_at"),
      ends_at: date("ends_at"),
      pass_enabled: sells,
      pass_prices: asNumbers(prices),
      pass_note: sells ? text("pass_note") : (edition?.pass_note ?? null),
    });
    if (!answer) return;
    say(edition ? "Edition saved." : `${answer.data.name} added.`);
    if (onSaved) onSaved(answer.data);
    else go(`/studio/editions/${answer.data.id}`);
  }

  return (
    <form method="post" onSubmit={save}>
      <fieldset className="pact-form" disabled={locked}>
        <div className="pair">
          <Input label="Name" name="name" defaultValue={edition?.name} maxLength={120} placeholder="Tenth edition" error={errors.name} />
          <Input label="Year" name="year" type="number" inputMode="numeric" min={1950} max={new Date().getFullYear() + 3} defaultValue={edition?.year ?? new Date().getFullYear()} error={errors.year} />
        </div>
        <Input label="Theme" name="theme" defaultValue={edition?.theme ?? ""} maxLength={190} optional error={errors.theme} />
        <Text label="About this edition" name="description" defaultValue={edition?.description ?? ""} rows={4} maxLength={6000} optional error={errors.description} />
        <div className="pair">
          <Input label="First day online" name="starts_at" type="date" defaultValue={dateOf(edition?.starts_at)} optional={!sells} error={errors.starts_at} />
          <Input label="Last day online" name="ends_at" type="date" defaultValue={dateOf(edition?.ends_at)} optional={!sells} help="Closes at midnight, UTC." error={errors.ends_at} />
        </div>
        <label className="form-check">
          <input type="checkbox" className="form-check-input" checked={sells} onChange={(event) => setSells(event.target.checked)} />
          <span>
            <strong>Sell a pass</strong>
            <small>One price opens every film you mark in the programme, until the last day.</small>
          </span>
        </label>
        {errors.pass_enabled && <div className="invalid-feedback mt-0">{errors.pass_enabled}</div>}
        {sells && (
          <>
            <Prices label="Pass price" help="Leave a currency empty and we do not sell in it." currencies={currencies} value={prices} onChange={setPrices} error={errors.pass_prices} />
            <Text label="Note beside the pass" name="pass_note" defaultValue={edition?.pass_note ?? ""} rows={2} maxLength={500} optional help="For example: half of every pass pays for the village screenings." error={errors.pass_note} />
          </>
        )}
      </fieldset>
      {!locked && (
        <div className="studio-save">
          <Send busy={busy || going}>{edition ? "Save edition" : "Add edition"}</Send>
          {problem && (
            <Alert kind="bad" live>
              {problem}
            </Alert>
          )}
        </div>
      )}
    </form>
  );
}
