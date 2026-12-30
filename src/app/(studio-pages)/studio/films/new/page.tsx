import type { Metadata } from "next";
import { redirect } from "next/navigation";
import NewFilm from "@/components/studio/NewFilm";
import StudioHead from "@/components/studio/StudioHead";
import { may, studio } from "@/lib/studio";

export const metadata: Metadata = { title: "Add a film" };

export default async function NewFilmPage() {
  const { publisher } = await studio("/studio/films/new");
  if (!may.content(publisher)) redirect("/studio/films");

  return (
    <>
      <StudioHead title="Add a film" back={{ href: "/studio/films", name: "Films" }} lead="Only your team can see it for now." />
      <NewFilm publisher={publisher.id} />
    </>
  );
}
