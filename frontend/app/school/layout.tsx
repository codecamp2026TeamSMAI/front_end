import type { ReactNode } from "react";
import { AdminHeader } from "@/components/nav/AdminHeader";
import { RequireRole } from "@/components/nav/RequireRole";

const schoolLinks = [
  { href: "/school/blocks", label: "Godziny szkolne" },
  { href: "/school/closed-dates", label: "Dni zamknięte" },
  { href: "/school/restrictions", label: "Ograniczenia" },
];

export default function SchoolLayout({ children }: { children: ReactNode }) {
  return (
    <RequireRole roles={["school_admin"]}>
      <AdminHeader title="Panel szkoły" links={schoolLinks} />
      <div className="mx-auto max-w-6xl px-4 py-6">{children}</div>
    </RequireRole>
  );
}
