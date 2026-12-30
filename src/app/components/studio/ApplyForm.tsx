"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useSession } from "@/ClientLayout";
import Alert from "@/components/Alert";
import { Choices, Input, Select, Send, Text } from "@/components/form/Field";
import { useGo } from "@/components/form/useGo";
import { useSend, values } from "@/components/form/useSend";
import type { Publisher } from "@/lib/studio-types";
import type { Me, Place } from "@/lib/types";

const NAME: Record<string, string> = { festival: "Name of the festival or its organiser", filmmaker: "Name you publish under", distributor: "Name of the company", collective: "Name of the collective" };

export default function ApplyForm({ user, countries }: { user: Me; countries: Place[] }) {
  const { country } = useSession();
  const router = useRouter();
  const { going, go } = useGo();
  const { busy, problem, errors, send } = useSend();
  const [type, setType] = useState("festival");
  const [agree, setAgree] = useState(false);

  async function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (going) return;
    const answer = await send<{ data: Publisher }>("studio/apply", "POST", { ...values(event.currentTarget), type, agree });
    if (!answer) return;
    document.cookie = `pact_publisher=${answer.data.id}; path=/; max-age=31536000; samesite=lax`;
    go("/studio");
    router.refresh();
  }

  return (
    <form method="post" className="pact-form pb-5" onSubmit={apply}>
      <Choices
        label="You are"
        name="type"
        value={type}
        onChange={setType}
        options={[
          { value: "festival", name: "A festival", about: "You programme films in editions with dates." },
          { value: "filmmaker", name: "A filmmaker or production company", about: "You release your own films." },
          { value: "distributor", name: "A distributor", about: "You release films for others and hold their rights." },
          { value: "collective", name: "A collective or organisation", about: "You make or commission films together." },
        ]}
        error={errors.type}
      />
      <Input label={NAME[type]} name="name" maxLength={190} error={errors.name} />
      <div className="pair">
        <Select label="Based in" name="country_code" defaultValue={country ?? ""} error={errors.country_code}>
          <option value="">Choose a country</option>
          {countries.map((place) => (
            <option key={place.code} value={place.code}>
              {place.name}
            </option>
          ))}
        </Select>
        <Input label="Website" name="website" type="url" maxLength={190} placeholder="https://" optional error={errors.website} />
      </div>
      <Text label="What do you want to show here?" name="application_note" rows={6} minLength={20} maxLength={4000} help="Which films or which edition, when, and for whom. Say if anyone in them could be put at risk." error={errors.application_note} />
      <Text label="About you, for the site" name="bio" rows={3} maxLength={4000} optional help="You can write this later." error={errors.bio} />
      <Input label="Contact person" name="contact_name" defaultValue={user.name} maxLength={120} autoComplete="name" error={errors.contact_name} />
      <div className="pair">
        <Input label="Contact email" name="contact_email" type="email" defaultValue={user.email} maxLength={190} autoComplete="email" error={errors.contact_email} />
        <Input label="Contact phone" name="contact_phone" type="tel" maxLength={40} autoComplete="tel" optional error={errors.contact_phone} />
      </div>
      <label className="form-check">
        <input type="checkbox" className="form-check-input" required checked={agree} onChange={(event) => setAgree(event.target.checked)} />
        <span>
          <strong>I have read how publishing works</strong>
          <small>
            Including <Link href="/publish#money">how the money is shared</Link> and the <Link href="/pages/terms">terms</Link>.
          </small>
        </span>
      </label>
      {errors.agree && <div className="invalid-feedback">{errors.agree}</div>}
      {problem && (
        <Alert kind="bad" live>
          {Object.keys(errors).length ? "Some answers need another look. They are marked above." : problem}
        </Alert>
      )}
      <div>
        <Send busy={busy || going}>Send application</Send>
      </div>
    </form>
  );
}
