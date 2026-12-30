import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Pager from "@/components/Pager";
import StudioHead from "@/components/studio/StudioHead";
import { read } from "@/lib/api";
import { day } from "@/lib/format";
import { may, studio } from "@/lib/studio";
import type { StatementLine } from "@/lib/studio-types";
import type { Page } from "@/lib/types";

export const metadata: Metadata = { title: "Every sale" };

const WHAT: Record<string, string> = { sale: "Sale", refund: "Refund", payout: "Payout", adjustment: "Correction" };
const AS: Record<string, string> = { rental: "Rental", pass: "Festival pass", screening: "Screening" };

export default async function StatementPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { publisher } = await studio("/studio/money/statement");
  if (!may.money(publisher)) redirect("/studio");
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const lines = await read<Page<StatementLine>>(`studio/${publisher.id}/money/statement?page=${page}`);

  return (
    <>
      <StudioHead title="Every sale" back={{ href: "/studio/money", name: "Money" }} lead="Each line shows what the viewer paid and what is yours. Viewers are never named.">
        {lines.data.length > 0 && (
          <a className="btn btn-outline-light" href={`/api/backend/studio/${publisher.id}/money/statement?format=csv`} download>
            Download as CSV
          </a>
        )}
      </StudioHead>
      {lines.data.length ? (
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">What</th>
                <th scope="col">For</th>
                <th scope="col" className="number">Viewer paid</th>
                <th scope="col" className="number">Yours</th>
                <th scope="col">Ready from</th>
              </tr>
            </thead>
            <tbody>
              {lines.data.map((line) => (
                <tr key={line.id}>
                  <td className="text-nowrap">{day(line.date, { month: "short" })}</td>
                  <td>{line.type === "sale" && line.purpose ? (AS[line.purpose] ?? WHAT.sale) : (WHAT[line.type] ?? line.type)}</td>
                  <td className="text-white">{line.for}</td>
                  <td className="number">{line.type === "payout" ? "" : line.paid}</td>
                  <td className="number text-white">{line.yours}</td>
                  <td className="text-nowrap">{day(line.available_at, { month: "short" })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>Nothing has been sold yet.</p>
      )}
      <Pager page={lines.meta.page} pages={lines.meta.pages} address={(to) => `/studio/money/statement?page=${to}`} />
    </>
  );
}
