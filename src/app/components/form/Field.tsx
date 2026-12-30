"use client";

import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";

type Shared = { label: string; error?: string; help?: ReactNode; optional?: boolean | string };

function Wrap({ id, label, error, help, optional, children }: Shared & { id: string; children: ReactNode }) {
  return (
    <div>
      <label className="form-label" htmlFor={id}>
        {label} {optional && <span className="optional">({optional === true ? "optional" : optional})</span>}
      </label>
      {children}
      {(error || help) && (
        <div id={`${id}-about`} className={error ? "invalid-feedback" : "form-text"}>
          {error ?? help}
        </div>
      )}
    </div>
  );
}

const about = (id: string, { error, help }: Shared) => ({ id, "aria-invalid": error ? true : undefined, "aria-describedby": error || help ? `${id}-about` : undefined });

export function Input({ label, error, help, optional, ...rest }: Shared & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const shared = { label, error, help, optional };
  return (
    <Wrap id={id} {...shared}>
      <input className="form-control" required={!optional} {...rest} {...about(id, shared)} />
    </Wrap>
  );
}

export function Text({ label, error, help, optional, ...rest }: Shared & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  const shared = { label, error, help, optional };
  return (
    <Wrap id={id} {...shared}>
      <textarea className="form-control" required={!optional} {...rest} {...about(id, shared)} />
    </Wrap>
  );
}

export function Select({ label, error, help, optional, children, ...rest }: Shared & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  const shared = { label, error, help, optional };
  return (
    <Wrap id={id} {...shared}>
      <select className="form-select" required={!optional} {...rest} {...about(id, shared)}>
        {children}
      </select>
    </Wrap>
  );
}

type Choice = { value: string; name: string; about?: string };

export function Choices({ label, name, options, value, onChange, error, row = false }: { label: string; name: string; options: Choice[]; value?: string; onChange?: (value: string) => void; error?: string; row?: boolean }) {
  return (
    <fieldset>
      <legend>{label}</legend>
      <div className={`pact-choices ${row ? "is-row" : ""}`}>
        {options.map((option) => (
          <label key={option.value}>
            <input
              type="radio"
              name={name}
              value={option.value}
              {...(onChange ? { checked: value === option.value, onChange: () => onChange(option.value) } : { defaultChecked: value === option.value })}
            />
            <span>
              <strong>{option.name}</strong>
              {option.about && <small>{option.about}</small>}
            </span>
          </label>
        ))}
      </div>
      {error && <div className="invalid-feedback">{error}</div>}
    </fieldset>
  );
}

/** People never see this field. Programs that fill in every box give themselves away. */
export const Trap = () => <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: "-9999px", width: 1, height: 1 }} />;

export function Send({ busy, children, className = "btn-primary" }: { busy: boolean; children: ReactNode; className?: string }) {
  return (
    <button className={`btn ${className} ${busy ? "is-busy" : ""}`} aria-disabled={busy}>
      {busy && <span className="pact-spinner" aria-hidden="true" />}
      {children}
    </button>
  );
}
