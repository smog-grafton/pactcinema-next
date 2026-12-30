"use client";

import { useId, useState, type InputEvent, type KeyboardEvent } from "react";
import type { Place } from "@/lib/types";

type Props = { label: string; options: Place[]; value: string[]; onChange: (value: string[]) => void; error?: string; help?: string; optional?: boolean | string; max?: number; add?: string };

/** Type to find, choose, repeat. For lists too long to show at once, such as countries. */
export default function Picks({ label, options, value, onChange, error, help, optional, max = 12, add = "Start typing" }: Props) {
  const id = useId();
  const [text, setText] = useState("");
  const [unknown, setUnknown] = useState("");
  const left = options.filter((option) => !value.includes(option.code));
  const full = value.length >= max;
  const wrong = unknown || error;

  function take(name: string) {
    const wanted = name.trim().toLowerCase();
    if (!wanted) return setUnknown("");
    // "Swahili" can only mean Kiswahili, so take it. "Guinea" could mean four countries, so ask.
    const close = left.filter((option) => option.name.toLowerCase().includes(wanted));
    const found = left.find((option) => option.name.toLowerCase() === wanted) ?? (wanted.length > 3 && close.length === 1 ? close[0] : undefined);
    if (!found) return setUnknown(options.some((option) => option.name.toLowerCase() === wanted) ? "" : `${name.trim()} is not in the list. Choose one of the suggestions.`);
    onChange([...value, found.code]);
    setText("");
    setUnknown("");
  }

  function type(event: InputEvent<HTMLInputElement>) {
    const next = event.currentTarget.value;
    setText(next);
    setUnknown("");
    // Browsers report a choice from the list differently from typing. "Niger" must not win while someone types "Nigeria".
    const how = (event.nativeEvent as unknown as { inputType?: string }).inputType;
    if (!how || how === "insertReplacementText") if (left.some((option) => option.name === next)) take(next);
  }

  function press(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      take(text);
    } else if (event.key === "Backspace" && !text && value.length) onChange(value.slice(0, -1));
  }

  return (
    <div className="pact-picks">
      <label className="form-label" htmlFor={id}>
        {label} {optional && <span className="optional">({optional === true ? "optional" : optional})</span>}
      </label>
      {value.length > 0 && (
        <ul>
          {value.map((code) => {
            const name = options.find((option) => option.code === code)?.name ?? code;
            return (
              <li key={code}>
                {name}
                <button type="button" aria-label={`Remove ${name}`} onClick={() => onChange(value.filter((each) => each !== code))}>
                  <i className="ph ph-x" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {!full && (
        <>
          <input id={id} className="form-control" list={`${id}-list`} value={text} placeholder={add} autoComplete="off" onInput={type} onChange={() => undefined} onKeyDown={press} onBlur={() => take(text)} aria-invalid={wrong ? true : undefined} aria-describedby={wrong || help ? `${id}-about` : undefined} />
          <datalist id={`${id}-list`}>
            {left.map((option) => (
              <option key={option.code} value={option.name} />
            ))}
          </datalist>
        </>
      )}
      {(wrong || help) && (
        <div id={`${id}-about`} className={wrong ? "invalid-feedback" : "form-text"} role={unknown ? "alert" : undefined}>
          {wrong || help}
        </div>
      )}
    </div>
  );
}
