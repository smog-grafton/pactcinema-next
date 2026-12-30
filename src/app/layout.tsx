import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/dm-sans/opsz.css";
import "@fontsource-variable/fraunces/opsz.css";
import "./assets/vendor/phosphor-icons/Fonts/regular/style.css";
import "./assets/vendor/phosphor-icons/Fonts/fill/style.css";
import "./styles/global.scss";
import ClientLayout from "./ClientLayout";
import FocusNewPage from "@/components/FocusNewPage";
import { config, me } from "@/lib/api";

const about = "Human-rights and festival films, streamed with the permission of the people who made them.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "PactCinema", template: "%s | PactCinema" },
  description: about,
  openGraph: { siteName: "PactCinema", type: "website", description: about },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#161a1b", colorScheme: "dark" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [user, site] = await Promise.all([me(), config()]);
  return (
    <html lang="en" data-bs-theme="dark">
      <body>
        <a className="skip-link" href="#main">
          Skip to the page
        </a>
        <ClientLayout user={user} country={site.country?.code ?? null}>
          {children}
          <FocusNewPage />
        </ClientLayout>
      </body>
    </html>
  );
}
