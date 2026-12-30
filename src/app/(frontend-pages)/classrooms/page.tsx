import type { Metadata } from "next";
import GroupUse from "@/components/request/GroupUse";

export const metadata: Metadata = { title: "Use a film in class", description: "Show a human-rights film to students, with permission and clear terms.", alternates: { canonical: "/classrooms" } };

export default function ClassroomsPage() {
  return (
    <GroupUse
      title="Use a film in class"
      lead="Schools, universities and training programmes can show films to a group with permission. Each film page says what to know before you watch, including distressing scenes."
      steps={[
        ["Ask about the film", "Open it, choose “Ask about class use”, and tell us how many students, where, and between which dates."],
        ["Read the quote", "We reply with the terms and the full price for your group. Some films cost nothing for schools."],
        ["Accept and pay", "Accept the quote online. Your booking is confirmed when the payment is, or at once if there is no fee."],
        ["Teach with it", "We arrange the copy with you before your first class."],
      ]}
    />
  );
}
