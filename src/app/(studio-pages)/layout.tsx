import type { Metadata } from "next";
import type { ReactNode } from "react";
import StudioFrame from "@/components/studio/StudioFrame";
import { me } from "@/lib/api";
import { studio } from "@/lib/studio";

export const metadata: Metadata = { title: { default: "Studio", template: "%s, PactCinema Studio" }, robots: { index: false } };

export default async function StudioLayout({ children }: { children: ReactNode }) {
  // Each page sends visitors to sign in or apply, because it knows which address to return to.
  const user = await me();
  if (!user?.publishers.length) return children;
  const { publisher } = await studio();

  return (
    <StudioFrame user={user} publisher={publisher}>
      {children}
    </StudioFrame>
  );
}
