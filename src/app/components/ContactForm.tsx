"use client";

import { useState, type FormEvent } from "react";
import Alert from "@/components/Alert";
import { Input, Select, Send, Text, Trap } from "@/components/form/Field";
import { useSend, values } from "@/components/form/useSend";
import type { Me } from "@/lib/types";

const TOPICS = [
  ["general", "A question"],
  ["payment", "A payment"],
  ["rights", "Rights to a film"],
  ["safety", "A person’s safety"],
  ["press", "Press"],
] as const;

export default function ContactForm({ user, topic }: { user: Me | null; topic?: string }) {
  const { busy, problem, errors, send } = useSend();
  const [sent, setSent] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (await send("contact", "POST", values(event.currentTarget))) setSent(true);
  }

  if (sent)
    return (
      <Alert kind="good" live>
        Your message has been sent. We reply by email.
      </Alert>
    );

  return (
    <form method="post" className="pact-form" onSubmit={submit}>
      <Trap />
      <Select label="What is it about?" name="topic" defaultValue={TOPICS.some(([value]) => value === topic) ? topic : "general"} error={errors.topic}>
        {TOPICS.map(([value, name]) => (
          <option key={value} value={value}>
            {name}
          </option>
        ))}
      </Select>
      <div className="pair">
        <Input label="Name" name="name" autoComplete="name" defaultValue={user?.name} maxLength={120} error={errors.name} />
        <Input label="Email" name="email" type="email" autoComplete="email" defaultValue={user?.email} error={errors.email} />
      </div>
      <Text label="Message" name="message" rows={6} minLength={10} maxLength={4000} error={errors.message} />
      {problem && <Alert kind="bad" live>{problem}</Alert>}
      <div>
        <Send busy={busy}>Send message</Send>
      </div>
    </form>
  );
}
