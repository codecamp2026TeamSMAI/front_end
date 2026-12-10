import type { ReactNode } from "react";
import { AdminHeader } from "@/components/nav/AdminHeader";
import { RequireRole } from "@/components/nav/RequireRole";

const operatorLinks = [
  { href: "/operator/reservations", label: "Rezerwacje" },
  { href: "/operator/access-events", label: "Dziennik wejść" },
  { href: "/operator/alerts", label: "Alerty" },
];

export default function OperatorLayout({ children }: { children: ReactNode }) {
  return (
    <RequireRole roles={["mosir_admin"]}>
      <AdminHeader title="Panel MOSiR" links={operatorLinks} />
      <div className="mx-auto max-w-6xl px-4 py-6">{children}</div>
    </RequireRole>
  );
}
