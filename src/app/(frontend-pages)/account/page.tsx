import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AccountForms from "@/components/account/AccountForms";
import BreadcrumbWidget from "@/components/BreadcrumbWidget";
import { me, read } from "@/lib/api";
import type { Page, Payment } from "@/lib/types";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await me();
  if (!user) redirect("/login?next=/account");
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const payments = await read<Page<Payment>>(`payments?page=${page}`);

  return (
    <>
      <BreadcrumbWidget title="Account" lead={user.email} />
      <div className="container-fluid">
        <AccountForms user={user} payments={payments} />
      </div>
    </>
  );
}
