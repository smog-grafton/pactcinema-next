import type { ReactNode } from "react";

/** Pages that stand alone, without the site's header and footer. */
export default function BlankLayout({ children }: { children: ReactNode }) {
  return (
    <main id="main" tabIndex={-1}>
      {children}
    </main>
  );
}
