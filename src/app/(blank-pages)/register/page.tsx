import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthFrame from "@/components/account/AuthFrame";
import { Register } from "@/components/account/AuthForms";
import { me } from "@/lib/api";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await me()) redirect(next);
  return (
    <AuthFrame title="Create an account" lead="You need one to rent a film, buy a festival pass or publish. Free films play without it.">
      <Register next={next} />
    </AuthFrame>
  );
}
