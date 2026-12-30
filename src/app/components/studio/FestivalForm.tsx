"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useSession } from "@/ClientLayout";
import Alert from "@/components/Alert";
import { Input, Select, Send, Text } from "@/components/form/Field";
import { useGo } from "@/components/form/useGo";
import { useSend } from "@/components/form/useSend";
import type { StudioFestival } from "@/lib/studio-types";
import type { Place } from "@/lib/types";

const FIELDS = ["name", "tagline", "description", "city", "country_code", "founded_year", "website"];

export default function FestivalForm({ publisher, festival, countries, locked = false }: { publisher: number; festival?: StudioFestival; countries: Place[]; locked?: boolean }) {
  const { say } = useSession();
  const router = useRouter();
  const { going, go } = useGo();
  const { busy, problem, errors, send } = useSend();

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (going) return;
    const given = new FormData(event.currentTarget);
    const body = Object.fromEntries(FIELDS.map((name) => [name, String(given.get(name) ?? "").trim() || null]));
    const answer = await send<{ data: StudioFestival }>(`studio/${publisher}/festivals${festival ? `/${festival.id}` : ""}`, festival ? "PATCH" : "POST", body);
    if (!answer) return;
    say(festival ? "Festival saved." : `${answer.data.name} added.`);
    if (festival) router.refresh();
    else go(`/studio/festivals/${answer.data.id}`);
  }

  return (
    <form method="post" onSubmit={save}>
      <fieldset className="pact-form" disabled={locked}>
        <Input label="Name" name="name" defaultValue={festival?.name} maxLength={190} error={errors.name} />
        <Input label="In one line" name="tagline" defaultValue={festival?.tagline ?? ""} maxLength={190} optional error={errors.tagline} />
        <Text label="About it" name="description" defaultValue={festival?.description ?? ""} rows={5} maxLength={6000} optional error={errors.description} />
        <div className="pair">
          <Input label="City" name="city" defaultValue={festival?.city ?? ""} maxLength={120} optional error={errors.city} />
          <Select label="Country" name="country_code" defaultValue={festival?.country_code ?? ""} optional error={errors.country_code}>
            <option value="">Not said</option>
            {countries.map((country) => (
              <option key={country.code} value={country.code}>
                {country.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="pair">
          <Input label="Started in" name="founded_year" type="number" inputMode="numeric" min={1900} max={new Date().getFullYear()} defaultValue={festival?.founded_year ?? ""} optional error={errors.founded_year} />
          <Input label="Its own website" name="website" type="url" defaultValue={festival?.website ?? ""} maxLength={190} placeholder="https://" optional error={errors.website} />
        </div>
      </fieldset>
      {!locked && (
        <div className="studio-save">
          <Send busy={busy || going}>{festival ? "Save festival" : "Add festival"}</Send>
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
