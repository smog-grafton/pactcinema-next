"use client";

import { useState } from "react";
import type { Prices as PriceList } from "@/lib/types";

type Props = { label: string; currencies: string[]; value: Record<string, string>; onChange: (value: Record<string, string>) => void; error?: string; help?: string };

const FIRST = ["UGX", "KES", "USD"];

export const asText = (prices: PriceList | [] | null | undefined): Record<string, string> => Object.fromEntries(Object.entries(prices ?? {}).map(([currency, amount]) => [currency, String(amount)]));
export const asNumbers = (prices: Record<string, string>): PriceList => Object.fromEntries(Object.entries(prices).filter(([, amount]) => Number(amount) > 0).map(([currency, amount]) => [currency, Number(amount)]));

/** One price per currency. An empty currency is simply not sold in. */
export default function Prices({ label, currencies, value, onChange, error, help }: Props) {
  const [shown, setShown] = useState(() => [...new Set([...FIRST, ...Object.keys(value)])].filter((currency) => currencies.includes(currency)));
  const rest = currencies.filter((currency) => !shown.includes(currency));

  return (
    <fieldset className="pact-prices">
      <legend className={help ? "mb-1" : ""}>{label}</legend>
      {help && <p className="form-text mt-0 mb-3">{help}</p>}
      <div className="price-list">
        {shown.map((currency) => (
          <label key={currency} className="input-group">
            <span className="input-group-text">{currency}</span>
            <input className="form-control" type="number" inputMode="decimal" min={0} step="any" value={value[currency] ?? ""} onChange={(event) => onChange({ ...value, [currency]: event.target.value })} />
          </label>
        ))}
        {rest.length > 0 && (
          <select className="form-select" aria-label="Add a currency" value="" onChange={(event) => setShown([...shown, event.target.value])}>
            <option value="">Add a currency</option>
            {rest.map((currency) => (
              <option key={currency}>{currency}</option>
            ))}
          </select>
        )}
      </div>
      {error && <div className="invalid-feedback">{error}</div>}
    </fieldset>
  );
}
