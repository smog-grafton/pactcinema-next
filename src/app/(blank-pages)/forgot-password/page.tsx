import type { Metadata } from "next";

import AuthFrame from "@/components/account/AuthFrame";
import { Forgot } from "@/components/account/AuthForms";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

export default function ForgotPage() {
  return (
    <AuthFrame title="Choose a new password" lead="Tell us your email and we send you a link that works for one hour.">
      <Forgot />
    </AuthFrame>
  );
}
