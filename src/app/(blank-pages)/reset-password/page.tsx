import type { Metadata } from "next";

import AuthFrame from "@/components/account/AuthFrame";
import { Reset } from "@/components/account/AuthForms";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string; email?: string }> }) {
  const { token, email } = await searchParams;
  return (
    <AuthFrame title="Choose a new password">
      <Reset token={String(token ?? "")} email={String(email ?? "")} />
    </AuthFrame>
  );
}
