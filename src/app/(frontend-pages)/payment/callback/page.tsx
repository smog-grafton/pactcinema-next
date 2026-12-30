import type { Metadata } from "next";
import { redirect } from "next/navigation";
import BreadcrumbWidget from "@/components/BreadcrumbWidget";
import PaymentReturn from "@/components/checkout/PaymentReturn";
import { data, me } from "@/lib/api";
import type { Payment } from "@/lib/types";

export const metadata: Metadata = { title: "Your payment", robots: { index: false } };

/** Where the payment company sends people back to, and where an unfinished payment can be picked up again. */
export default async function PaymentCallbackPage({ searchParams }: { searchParams: Promise<{ ref?: string; cancelled?: string; status?: string }> }) {
  const query = await searchParams;
  const reference = String(query.ref ?? "").replace(/[^\w-]/g, "");
  if (!reference) redirect("/account#payments");
  if (!(await me())) redirect(`/login?next=${encodeURIComponent(`/payment/callback?ref=${reference}`)}`);
  const payment = await data<Payment>(`payments/${reference}`);

  return (
    <>
      <BreadcrumbWidget title="Your payment" lead={`${payment.title}, ${payment.amount}`} />
      <div className="container-fluid">
        <div style={{ maxWidth: "36rem" }}>
          <PaymentReturn payment={payment} left={query.cancelled === "1" || query.status === "cancelled"} />
        </div>
      </div>
    </>
  );
}
