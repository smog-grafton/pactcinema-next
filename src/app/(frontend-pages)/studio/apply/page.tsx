import type { Metadata } from "next";
import { redirect } from "next/navigation";
import BreadcrumbWidget from "@/components/BreadcrumbWidget";
import ApplyForm from "@/components/studio/ApplyForm";
import { me, read } from "@/lib/api";
import type { Places } from "@/lib/studio-types";

export const metadata: Metadata = { title: "Apply to publish", robots: { index: false } };

export default async function ApplyPage() {
  const user = await me();
  if (!user) redirect("/login?next=/studio/apply");
  if (user.publishers.some((publisher) => publisher.status === "pending" && publisher.role === "owner")) redirect("/studio");
  const places = await read<Places>("countries");

  return (
    <>
      <BreadcrumbWidget title="Apply to publish" lead="It takes about five minutes. A person reads it and replies by email. Until then you can open your studio and prepare films." back={{ href: "/publish", name: "Publish with us" }} />
      <div className="container-fluid">
        <ApplyForm user={user} countries={places.data} />
      </div>
    </>
  );
}
