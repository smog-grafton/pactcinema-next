import type { Metadata } from "next";
import StudioHead from "@/components/studio/StudioHead";
import TeamBoard from "@/components/studio/TeamBoard";
import { data } from "@/lib/api";
import { may, studio } from "@/lib/studio";
import type { Member } from "@/lib/studio-types";

export const metadata: Metadata = { title: "Team" };

export default async function StudioTeamPage() {
  const { publisher } = await studio("/studio/team");
  const team = await data<Member[]>(`studio/${publisher.id}/team`);

  return (
    <>
      <StudioHead title="Team" lead={publisher.role === "owner" ? "Give each person only what they need." : "The owner adds and removes people."} />
      <TeamBoard publisher={publisher.id} initial={team} edits={may.owner(publisher)} />
    </>
  );
}
