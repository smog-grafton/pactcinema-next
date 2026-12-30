import type { ReactNode } from "react";
import FooterDefault from "@/components/partials/FooterDefault";
import HeaderDefault from "@/components/partials/HeaderDefault";
import MobileFooter from "@/components/partials/MobileFooter";
import { config } from "@/lib/api";

export default async function FrontendLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <HeaderDefault />
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <FooterDefault config={await config()} />
      <MobileFooter />
    </>
  );
}
