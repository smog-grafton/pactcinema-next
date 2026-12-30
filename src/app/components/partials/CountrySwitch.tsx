"use client";

import { useRouter } from "next/navigation";
import type { Place } from "@/lib/types";
import { call } from "@/lib/client";

const TRY = ["UG", "KE", "NP", "CO", "DE", "GB", "US", "BR", "IN"];

/** Test sites only: look at the site as somebody in another country. */
export default function CountrySwitch({ country }: { country: Place | null }) {
  const router = useRouter();
  const names = new Intl.DisplayNames("en", { type: "region" });
  const codes = country && !TRY.includes(country.code) ? [country.code, ...TRY] : TRY;

  return (
    <label className="d-flex align-items-center gap-2 mb-0">
      Test as a visitor from
      <select
        className="form-select form-select-sm w-auto"
        value={country?.code ?? ""}
        onChange={async (event) => {
          await call("/api/country", { method: "POST", body: { country: event.target.value } }).catch(() => null);
          router.refresh();
        }}
      >
        {!country && <option value="">Unknown</option>}
        {codes.map((code) => (
          <option key={code} value={code}>
            {names.of(code)}
          </option>
        ))}
      </select>
    </label>
  );
}
