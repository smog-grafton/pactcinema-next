import type { Metadata } from "next";
import ProfileForm from "@/components/studio/ProfileForm";
import StudioHead from "@/components/studio/StudioHead";
import { data, read } from "@/lib/api";
import { may, studio } from "@/lib/studio";
import type { Overview, Places } from "@/lib/studio-types";

export const metadata: Metadata = { title: "Profile" };

export default async function StudioProfilePage() {
  const { publisher } = await studio("/studio/profile");
  const [page, places] = await Promise.all([data<Overview>(`studio/${publisher.id}`), read<Places>("countries")]);

  return (
    <>
      <StudioHead title="Profile" lead="What people read about you beside your films and festivals." />
      <ProfileForm publisher={page.publisher} countries={places.data} locked={!may.owner(publisher)} />
    </>
  );
}
