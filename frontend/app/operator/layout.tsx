import type { ReactNode } from "react";
import { OperatorHeader } from "@/components/nav/OperatorHeader";
import { RequireRole } from "@/components/nav/RequireRole";

export default function OperatorLayout({ children }: { children: ReactNode }) {
  return (
    <RequireRole roles={["mosir_admin"]}>
      <OperatorHeader />
      <div className="mx-auto max-w-6xl px-4 py-6">{children}</div>
    </RequireRole>
  );
}
