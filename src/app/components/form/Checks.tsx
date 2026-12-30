"use client";

type Option<T> = { value: T; name: string; about?: string | null };
type Props<T> = { label: string; options: Option<T>[]; value: T[]; onChange: (value: T[]) => void; error?: string; help?: string; max?: number; row?: boolean };

/** Several answers from a short list. When the limit is reached the rest wait until one is taken off. */
export default function Checks<T extends string | number>({ label, options, value, onChange, error, help, max = Infinity, row = false }: Props<T>) {
  return (
    <fieldset>
      <legend className={help ? "mb-1" : ""}>{label}</legend>
      {help && <p className="form-text mt-0 mb-3">{help}</p>}
      <div className={`pact-choices ${row ? "is-tags" : ""}`}>
        {options.map((option) => {
          const on = value.includes(option.value);
          return (
            <label key={option.value}>
              <input type="checkbox" checked={on} disabled={!on && value.length >= max} onChange={() => onChange(on ? value.filter((each) => each !== option.value) : [...value, option.value])} />
              <span>
                <strong>{option.name}</strong>
                {option.about && <small>{option.about}</small>}
              </span>
            </label>
          );
        })}
      </div>
      {error && <div className="invalid-feedback">{error}</div>}
    </fieldset>
  );
}
