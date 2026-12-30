"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useSession } from "@/ClientLayout";
import Alert from "@/components/Alert";
import { Input, Select, Send, Text } from "@/components/form/Field";
import { useSend } from "@/components/form/useSend";
import type { Publisher } from "@/lib/studio-types";
import type { Place } from "@/lib/types";
import PictureField from "./PictureField";

export default function ProfileForm({ publisher, countries, locked }: { publisher: Publisher; countries: Place[]; locked: boolean }) {
  const { say } = useSession();
  const router = useRouter();
  const { busy, problem, errors, send } = useSend();
  const { contact } = publisher;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = Object.fromEntries([...new FormData(event.currentTarget)].map(([name, value]) => [name, String(value).trim() || null]));
    if (!(await send(`studio/${publisher.id}`, "PATCH", body))) return;
    say("Profile saved.");
    router.refresh();
  }

  return (
    <>
      {locked && <Alert>Only the owner can change this page.</Alert>}
      <section>
        <PictureField label="Logo" about="Square, at least 400 pixels across." image={publisher.logo} address={`studio/${publisher.id}/logo`} shape="1" wide="10rem" most={8} locked={locked} onSaved={() => router.refresh()} />
      </section>
      <section>
        <form method="post" onSubmit={save}>
          <fieldset className="pact-form" disabled={locked}>
            <h2 className="main-title">Public</h2>
            <Input label="Name" name="name" defaultValue={publisher.name} maxLength={190} error={errors.name} />
            <Text label="About you" name="bio" defaultValue={publisher.bio ?? ""} rows={5} maxLength={4000} optional error={errors.bio} />
            <div className="pair">
              <Select label="Country" name="country_code" defaultValue={publisher.country_code ?? ""} error={errors.country_code}>
                <option value="">Choose</option>
                {countries.map((country) => (
                  <option key={country.code} value={country.code}>
                    {country.name}
                  </option>
                ))}
              </Select>
              <Input label="Website" name="website" type="url" defaultValue={publisher.website ?? ""} maxLength={190} placeholder="https://" optional error={errors.website} />
            </div>
            {contact && (
              <>
                <h2 className="main-title mt-4">Only for us</h2>
                <Input label="Name on your agreements" name="legal_name" defaultValue={contact.legal_name ?? ""} maxLength={190} optional help="The person or organisation that signs and is paid." error={errors.legal_name} />
                <Input label="Contact person" name="contact_name" defaultValue={contact.name ?? ""} maxLength={120} error={errors.contact_name} />
                <div className="pair">
                  <Input label="Contact email" name="contact_email" type="email" defaultValue={contact.email ?? ""} maxLength={190} error={errors.contact_email} />
                  <Input label="Contact phone" name="contact_phone" type="tel" defaultValue={contact.phone ?? ""} maxLength={40} optional error={errors.contact_phone} />
                </div>
              </>
            )}
          </fieldset>
          {!locked && (
            <div className="studio-save">
              <Send busy={busy}>Save profile</Send>
              {problem && (
                <Alert kind="bad" live>
                  {problem}
                </Alert>
              )}
            </div>
          )}
        </form>
      </section>
    </>
  );
}
