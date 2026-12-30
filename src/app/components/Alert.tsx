import type { ReactNode } from "react";

const ICON = { bad: "ph-warning-circle", good: "ph-check-circle", wait: "ph-clock", info: "ph-info" };

export default function Alert({ kind = "info", children, live = false }: { kind?: keyof typeof ICON; children: ReactNode; live?: boolean }) {
  return (
    <div className={`pact-alert is-${kind}`} role={live ? (kind === "bad" ? "alert" : "status") : undefined}>
      <i className={`ph ${ICON[kind]}`} aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}
