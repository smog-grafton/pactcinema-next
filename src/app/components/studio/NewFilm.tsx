"use client";

import type { FormEvent } from "react";
import Alert from "@/components/Alert";
import { Choices, Input, Send } from "@/components/form/Field";
import { useGo } from "@/components/form/useGo";
import { useSend, values } from "@/components/form/useSend";
import type { StudioFilm } from "@/lib/studio-types";
import { KIND } from "@/lib/studio-words";

export default function NewFilm({ publisher }: { publisher: number }) {
  const { going, go } = useGo();
  const { busy, problem, errors, send } = useSend();

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (going) return;
    const answer = await send<{ data: StudioFilm }>(`studio/${publisher}/films`, "POST", values(event.currentTarget));
    if (answer) go(`/studio/films/${answer.data.id}`);
  }

  return (
    <form method="post" className="pact-form" onSubmit={add}>
      <Input label="Title" name="title" maxLength={190} help="As it should appear on the site." error={errors.title} autoFocus />
      <Choices
        label="Length"
        name="format"
        value="feature"
        row
        options={[
          { value: "feature", name: "Feature", about: "About an hour or longer" },
          { value: "short", name: "Short", about: "Under 40 minutes" },
          { value: "series", name: "Series", about: "Two or more episodes" },
        ]}
        error={errors.format}
      />
      <Choices label="Kind" name="kind" value="documentary" row options={Object.entries(KIND).map(([value, name]) => ({ value, name }))} error={errors.kind} />
      {problem && !Object.keys(errors).length && (
        <Alert kind="bad" live>
          {problem}
        </Alert>
      )}
      <div>
        <Send busy={busy || going}>Add film</Send>
      </div>
    </form>
  );
}
