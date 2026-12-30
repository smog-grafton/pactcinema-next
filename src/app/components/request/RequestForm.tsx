"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useSession } from "@/ClientLayout";
import Alert from "@/components/Alert";
import { Choices, Input, Select, Send, Text, Trap } from "@/components/form/Field";
import { useSend, values } from "@/components/form/useSend";
import type { FilmDetail, Me, Place } from "@/lib/types";

type Type = "education" | "screening";
type Props = { film: FilmDetail; allowed: Type[]; wanted: Type; countries: Place[]; user: Me | null };

export default function RequestForm({ film, allowed, wanted, countries, user }: Props) {
  const { country } = useSession();
  const { busy, problem, errors, send } = useSend();
  const [type, setType] = useState<Type>(wanted);
  const [sent, setSent] = useState<{ reference: string; address: string } | null>(null);
  const today = new Date().toISOString().slice(0, 10);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const answer = await send<{ data: { reference: string }; key: string | null }>("screening-requests", "POST", { ...values(event.currentTarget), film: film.slug, type });
    if (!answer) return;
    const { reference } = answer.data;
    setSent({ reference, address: `/requests/${reference}${answer.key ? `?key=${encodeURIComponent(answer.key)}` : ""}` });
    window.scrollTo({ top: 0 });
  }

  if (sent)
    return (
      <div className="pact-form" role="status">
        <h2 className="mb-0">Your request is with us</h2>
        <p className="mb-0">
          Its reference is <strong className="text-white">{sent.reference}</strong>. We emailed you a private link to follow it and to read our quote. Nothing is booked or owed until you accept one.
        </p>
        <div className="d-flex flex-wrap gap-3">
          <Link className="btn btn-primary" href={sent.address}>
            Follow this request
          </Link>
          <Link className="btn btn-outline-light" href={`/films/${film.slug}`}>
            Back to the film
          </Link>
        </div>
      </div>
    );

  return (
    <form method="post" className="pact-form" onSubmit={submit}>
      <Trap />
      {allowed.length > 1 && (
        <Choices
          label="What is it for?"
          name="use"
          value={type}
          onChange={(value) => setType(value as Type)}
          options={[
            { value: "education", name: "A class or training", about: "Students or trainees, not open to the public." },
            { value: "screening", name: "An audience", about: "A hall, cinema, workplace, festival or online event." },
          ]}
        />
      )}
      <div className="pair">
        <Input label="Your name" name="contact_name" autoComplete="name" defaultValue={user?.name} maxLength={120} error={errors.contact_name} />
        <Input label="Organisation" name="organisation" autoComplete="organization" optional maxLength={190} error={errors.organisation} />
      </div>
      <div className="pair">
        <Input label="Email" name="email" type="email" autoComplete="email" defaultValue={user?.email} error={errors.email} />
        <Input label="Phone" name="phone" type="tel" autoComplete="tel" optional maxLength={40} error={errors.phone} />
      </div>
      <Choices
        label="How will people watch?"
        name="format"
        value="in_person"
        row
        error={errors.format}
        options={[
          { value: "in_person", name: "In one place" },
          { value: "online", name: "Online" },
          { value: "hybrid", name: "Both" },
        ]}
      />
      <div className="pair">
        <Select label="Country" name="country_code" defaultValue={country ?? ""} error={errors.country_code}>
          <option value="" disabled>
            Choose
          </option>
          {countries.map((item) => (
            <option key={item.code} value={item.code}>
              {item.name}
            </option>
          ))}
        </Select>
        <Input label="City or town" name="city" optional maxLength={120} error={errors.city} />
      </div>
      <div className="pair">
        <Input label="First day" name="starts_on" type="date" min={today} error={errors.starts_on} />
        <Input label="Last day" name="ends_on" type="date" min={today} optional help="Leave empty for a single day." error={errors.ends_on} />
      </div>
      <Input label={type === "education" ? "Number of students" : "People you expect"} name="audience_size" type="number" inputMode="numeric" min={1} max={1000000} help="A good guess is enough." error={errors.audience_size} />
      <Choices
        label="Will people pay to come?"
        name="admission"
        value="free"
        row
        error={errors.admission}
        options={[
          { value: "free", name: "No, it is free" },
          { value: "ticketed", name: "Yes, with tickets" },
        ]}
      />
      <Text label="Anything else we should know" name="message" rows={4} optional maxLength={4000} help="A discussion afterwards, subtitles you need, or who your audience is." error={errors.message} />
      {problem && <Alert kind="bad" live>{problem}</Alert>}
      <div>
        <Send busy={busy}>{type === "education" ? "Ask about class use" : "Request a screening"}</Send>
      </div>
    </form>
  );
}
