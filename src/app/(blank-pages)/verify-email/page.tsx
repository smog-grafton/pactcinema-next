import type { Metadata } from "next";

import AuthFrame from "@/components/account/AuthFrame";
import { Verify } from "@/components/account/AuthForms";

export const metadata: Metadata = { title: "Confirm your email", robots: { index: false } };

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ link?: string }> }) {
  return (
    <AuthFrame title="Confirm your email">
      <Verify link={String((await searchParams).link ?? "")} />
    </AuthFrame>
  );
}
