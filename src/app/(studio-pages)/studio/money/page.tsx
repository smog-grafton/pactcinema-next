import type { Metadata } from "next";
import { redirect } from "next/navigation";
import MoneyBoard from "@/components/studio/MoneyBoard";
import { config, data } from "@/lib/api";
import { may, studio } from "@/lib/studio";
import type { Money } from "@/lib/studio-types";

export const metadata: Metadata = { title: "Money" };

export default async function StudioMoneyPage() {
  const { publisher } = await studio("/studio/money");
  if (!may.money(publisher)) redirect("/studio");
  const [money, site] = await Promise.all([data<Money>(`studio/${publisher.id}/money`), config()]);

  return <MoneyBoard publisher={publisher.id} approved={publisher.status === "approved"} money={money} currencies={Object.keys(site.currencies)} />;
}
