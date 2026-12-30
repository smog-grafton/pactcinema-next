import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthFrame from "@/components/account/AuthFrame";
import { SignIn } from "@/components/account/AuthForms";
import { me } from "@/lib/api";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await me()) redirect(next);
  return (
    <AuthFrame title="Sign in">
      <SignIn next={next} />
    </AuthFrame>
  );
}
