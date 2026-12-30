import type { Metadata } from "next";
import GroupUse from "@/components/request/GroupUse";

export const metadata: Metadata = { title: "Host a screening", description: "Show a film in a hall, a cinema, a festival or online. Tell us about your audience and we reply with terms and a price.", alternates: { canonical: "/screenings" } };

export default function ScreeningsPage() {
  return (
    <GroupUse
      title="Host a screening"
      lead="A rental is for one household. To show a film in a hall, a cinema, a workplace or at a festival, ask for a screening. The filmmakers are paid for it."
      steps={[
        ["Send a request", "Open the film, choose “Request a screening”, and tell us the date, place and size of your audience."],
        ["Read the quote", "We check the rights for your country and date, then send you the terms and the full price. Nothing is owed yet."],
        ["Accept and pay", "Your booking is confirmed when the payment is. If there is no fee, accepting is enough."],
        ["Show the film", "We arrange the screening copy with you before the day."],
      ]}
    />
  );
}
