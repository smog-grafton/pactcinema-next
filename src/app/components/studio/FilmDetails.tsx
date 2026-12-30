"use client";

import { Fragment, useState, type FormEvent } from "react";
import { useSession } from "@/ClientLayout";
import Alert from "@/components/Alert";
import Checks from "@/components/form/Checks";
import { Input, Select, Send, Text } from "@/components/form/Field";
import Picks from "@/components/form/Picks";
import { useSend } from "@/components/form/useSend";
import { joined } from "@/lib/format";
import type { Options, StudioFilm } from "@/lib/studio-types";
import { KIND } from "@/lib/studio-words";
import type { Place } from "@/lib/types";
import type { Part } from "./FilmEditor";

/** These can wait while someone is still writing, but we cannot check a film without them. */
const LATER = "needed before you send it";
const TEXTS = ["title", "original_title", "kind", "hook", "synopsis", "production_year", "public_credit", "content_note", "age_rating"];

export default function FilmDetails({ film, setFilm, address, locked, options, countries }: Part & { options: Options; countries: Place[] }) {
  const { say } = useSession();
  const { busy, problem, errors, send } = useSend();
  const [places, setPlaces] = useState(film.country_codes);
  const [genres, setGenres] = useState(film.genres);
  const [themes, setThemes] = useState(film.themes);
  const [withheld, setWithheld] = useState(film.credits_withheld);
  const [hook, setHook] = useState(film.hook ?? "");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const given = new FormData(form);
    // Emptied fields are sent as null, so that clearing one really clears it.
    const texts = Object.fromEntries(TEXTS.map((name) => [name, String(given.get(name) ?? "").trim() || null]));
    const note = form.elements.namedItem("safety_note") as HTMLTextAreaElement;
    const answer = await send<{ data: StudioFilm }>(address, "PATCH", { ...texts, country_codes: places, genres, themes, credits_withheld: withheld, ...(note.value.trim() ? { safety_note: note.value } : {}) });
    if (!answer) return;
    note.value = "";
    setFilm(answer.data);
    say("Details saved.");
  }

  if (locked) {
    const names = (chosen: number[], from: { id: number; name: string }[]) => from.filter((each) => chosen.includes(each.id)).map((each) => each.name).join(", ");
    const facts: [string, string | null][] = [
      ["Hook", film.hook],
      ["Synopsis", film.synopsis],
      ["Made in", [joined(film.country_codes.map((code) => countries.find((place) => place.code === code)?.name ?? code)), film.production_year].filter(Boolean).join(", ")],
      ["Credit", film.credits_withheld ? "Withheld for safety" : film.public_credit],
      ["Genres", names(film.genres, options.genres)],
      ["Themes", names(film.themes, options.themes)],
      ["Content note", film.content_note],
      ["Age guidance", film.age_rating],
    ];
    return (
      <section id="details">
        <h2 className="main-title">About the film</h2>
        <dl className="pact-facts studio-facts">
          {facts
            .filter(([, answer]) => answer)
            .map(([name, answer]) => (
              <Fragment key={name}>
                <dt>{name}</dt>
                <dd>{answer}</dd>
              </Fragment>
            ))}
        </dl>
      </section>
    );
  }

  return (
    <section id="details">
      <h2 className="main-title">About the film</h2>
      <form method="post" onSubmit={save}>
        <div className="pact-form">
          <Input label="Title" name="title" defaultValue={film.title} maxLength={190} error={errors.title} />
          <Input label="Title in its own language" name="original_title" defaultValue={film.original_title ?? ""} maxLength={190} optional error={errors.original_title} />
          <Text label="Hook" name="hook" rows={2} value={hook} onChange={(event) => setHook(event.target.value)} maxLength={280} optional={LATER} help={`One sentence that makes someone want to watch. ${280 - hook.length} characters left.`} error={errors.hook} />
          <Text label="Synopsis" name="synopsis" defaultValue={film.synopsis} rows={7} maxLength={6000} optional={LATER} error={errors.synopsis} />
          <div className="pair">
            <Select label="Kind" name="kind" defaultValue={film.kind} error={errors.kind}>
              {Object.entries(KIND).map(([value, name]) => (
                <option key={value} value={value}>
                  {name}
                </option>
              ))}
            </Select>
            <Input label="Year finished" name="production_year" type="number" inputMode="numeric" min={1890} max={new Date().getFullYear() + 1} defaultValue={film.production_year ?? ""} optional={LATER} error={errors.production_year} />
          </div>
          <Picks label="Countries of production" options={countries} value={places} onChange={setPlaces} optional={LATER} error={errors.country_codes} />
          <Checks label="Genres" help="Up to four." row max={4} options={options.genres.map((genre) => ({ value: genre.id, name: genre.name }))} value={genres} onChange={setGenres} error={errors.genres} />
          <Checks label="Themes" help="Up to four. People browse films by these." row max={4} options={options.themes.map((theme) => ({ value: theme.id, name: theme.name }))} value={themes} onChange={setThemes} error={errors.themes} />

          <h3>Credits and safety</h3>
          <Input label="Credit line" name="public_credit" defaultValue={film.public_credit ?? ""} maxLength={190} optional={LATER} disabled={withheld} placeholder="Directed by …" help="Shown beside the title." error={errors.public_credit} />
          <label className="form-check">
            <input type="checkbox" className="form-check-input" checked={withheld} onChange={(event) => setWithheld(event.target.checked)} />
            <span>
              <strong>Withhold all names</strong>
              <small>The site says that credits are withheld for safety. No name appears on the page, in search or in link previews.</small>
            </span>
          </label>
          <Text label="Note for our safety team" name="safety_note" rows={3} maxLength={4000} optional help={`${film.has_safety_note ? "You already sent a note. Write here to add to it. " : ""}Tell us who could be at risk and how. Only our safety team reads it, and it is not shown here again.`} error={errors.safety_note} />
          <Text label="Content note for viewers" name="content_note" defaultValue={film.content_note ?? ""} rows={2} maxLength={500} optional help="For example: scenes of police violence, flashing light." error={errors.content_note} />
          <Input label="Age guidance" name="age_rating" defaultValue={film.age_rating ?? ""} maxLength={20} optional placeholder="12+" error={errors.age_rating} />
        </div>
        <div className="studio-save">
          <Send busy={busy}>Save details</Send>
          {problem && (
            <Alert kind="bad" live>
              {Object.keys(errors).length ? "Some answers need another look. They are marked above." : problem}
            </Alert>
          )}
        </div>
      </form>
    </section>
  );
}
