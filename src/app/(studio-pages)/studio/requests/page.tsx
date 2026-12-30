import type { Metadata } from "next";
import State from "@/components/State";
import StudioHead from "@/components/studio/StudioHead";
import { data } from "@/lib/api";
import { day } from "@/lib/format";
import { studio } from "@/lib/studio";
import type { StudioRequest } from "@/lib/studio-types";
import { REQUEST_STATE } from "@/lib/studio-words";

export const metadata: Metadata = { title: "Screening requests" };

export default async function StudioRequestsPage() {
  const { publisher } = await studio("/studio/requests");
  const requests = await data<StudioRequest[]>(`studio/${publisher.id}/requests`);

  return (
    <>
      <StudioHead title="Screening requests" lead="Schools, halls and community groups asking for your films. We check the rights, agree the price with you and send the quote." />
      {requests.length ? (
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Film</th>
                <th scope="col">Asked by</th>
                <th scope="col">For</th>
                <th scope="col">Where</th>
                <th scope="col">Date</th>
                <th scope="col" className="number">People</th>
                <th scope="col">State</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((item) => (
                <tr key={item.reference}>
                  <td>
                    <span className="text-white">{item.film ?? "A removed film"}</span>
                    <small className="d-block text-quiet">{item.reference}</small>
                  </td>
                  <td>{item.organisation}</td>
                  <td>{item.type === "education" ? "Class use" : "Screening"}</td>
                  <td>{item.where}</td>
                  <td className="text-nowrap">{item.starts_on ? day(item.starts_on, { month: "short" }) : "Not set"}</td>
                  <td className="number">{item.audience_size?.toLocaleString("en") ?? ""}</td>
                  <td>
                    <State of={REQUEST_STATE[item.status] ?? [item.status, ""]} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="pact-empty pt-0">
          <h2>No requests yet</h2>
          <p>They arrive here when someone asks to show one of your films to a group. A film can be asked for once its terms include group screenings or class use.</p>
        </div>
      )}
    </>
  );
}
