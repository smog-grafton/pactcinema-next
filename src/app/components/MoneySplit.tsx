"use client";

import { useState } from "react";
import { money } from "@/lib/format";

const START: Record<string, number> = { UGX: 12000, KES: 450, USD: 4 };

/** The live terms worked through on a price the reader can change. */
export default function MoneySplit({ share, cost }: { share: number; cost: number }) {
  const [currency, setCurrency] = useState("UGX");
  const [price, setPrice] = useState(START.UGX);
  const costs = (price * cost) / 100;
  const yours = ((price - costs) * share) / 100;
  const parts = [
    { name: "You", amount: yours, tone: "yours" },
    { name: "PactCinema", amount: price - costs - yours, tone: "ours" },
    { name: "Payment and streaming", amount: costs, tone: "cost" },
  ];

  return (
    <div className="pact-note money-split">
      <h3 className="h4">From one rental</h3>
      <div className="d-flex gap-2 mt-3">
        <label className="flex-grow-1">
          <span className="visually-hidden">Price</span>
          <input className="form-control" type="number" min={0} max={1000000} value={price || ""} onChange={(event) => setPrice(Math.max(0, Number(event.target.value)))} />
        </label>
        <label>
          <span className="visually-hidden">Currency</span>
          <select
            className="form-select"
            value={currency}
            onChange={(event) => {
              setCurrency(event.target.value);
              setPrice(START[event.target.value]);
            }}
          >
            {Object.keys(START).map((code) => (
              <option key={code}>{code}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="split-bar" aria-hidden="true">
        {parts.map((part) => (
          <span key={part.name} className={part.tone} style={{ flexGrow: price ? part.amount / price : 1 / 3 }} />
        ))}
      </div>
      <dl aria-live="polite">
        {parts.map((part) => (
          <div key={part.name}>
            <dt className={part.tone}>{part.name}</dt>
            <dd>{money(currency, part.amount)}</dd>
          </div>
        ))}
      </dl>
      <p className="note-facts">An example with our starting terms, before any tax you owe.</p>
    </div>
  );
}
