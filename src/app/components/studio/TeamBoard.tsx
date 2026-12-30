"use client";

import { useState, type FormEvent } from "react";
import { useSession } from "@/ClientLayout";
import Alert from "@/components/Alert";
import Confirm from "@/components/Confirm";
import { Choices, Input, Send } from "@/components/form/Field";
import { useSend, values } from "@/components/form/useSend";
import type { Member } from "@/lib/studio-types";
import { ROLE } from "@/lib/studio-words";

export default function TeamBoard({ publisher, initial, edits }: { publisher: number; initial: Member[]; edits: boolean }) {
  const { say } = useSession();
  const [team, setTeam] = useState(initial);
  const [key, setKey] = useState(0);
  const adding = useSend();
  const removing = useSend();

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const given = values(event.currentTarget);
    const answer = await adding.send<{ data: Member[] }>(`studio/${publisher}/team`, "POST", given);
    if (!answer) return;
    setTeam(answer.data);
    setKey((current) => current + 1);
    say(`${given.email} added.`);
  }

  async function remove(member: Member) {
    const answer = await removing.send<{ data: Member[] }>(`studio/${publisher}/team/${member.id}`, "DELETE");
    if (!answer) return;
    setTeam(answer.data);
    say(`${member.name} removed.`);
  }

  return (
    <>
      <ul className="studio-rows">
        {team.map((member) => (
          <li key={member.id}>
            <span>
              <strong>
                {member.name}
                {member.you && " (you)"}
              </strong>
              <small className="d-block text-quiet">{member.email}</small>
            </span>
            <span>{ROLE[member.role]?.name ?? member.role}</span>
            {edits && member.role !== "owner" ? (
              <Confirm ask={`Remove ${member.name}?`} yes="Remove" busy={removing.busy} onYes={() => remove(member)}>
                Remove
              </Confirm>
            ) : (
              <span />
            )}
          </li>
        ))}
      </ul>
      {removing.problem && (
        <Alert kind="bad" live>
          {removing.problem}
        </Alert>
      )}
      {edits && (
        <section>
          <h2 className="main-title">Add someone</h2>
          <form method="post" key={key} className="pact-form" onSubmit={add}>
            <Input label="Their email" name="email" type="email" autoComplete="off" help="They need a PactCinema account with this address first." error={adding.errors.email} />
            <Choices label="What they do" name="role" value="editor" options={["editor", "finance"].map((role) => ({ value: role, ...ROLE[role] }))} error={adding.errors.role} />
            {adding.problem && !Object.keys(adding.errors).length && (
              <Alert kind="bad" live>
                {adding.problem}
              </Alert>
            )}
            <div>
              <Send busy={adding.busy}>Add to the team</Send>
            </div>
          </form>
        </section>
      )}
    </>
  );
}
