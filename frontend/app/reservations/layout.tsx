// Created by Person B (route guard + bottom nav). Ask Person B before changing.
import type { ReactNode } from "react";
import { RequireRole } from "@/components/nav/RequireRole";
import { ResidentBottomNav } from "@/components/nav/ResidentBottomNav";

export default function ReservationsLayout({ children }: { children: ReactNode }) {
  return (
    <RequireRole roles={["resident"]}>
      <div className="pb-24">{children}</div>
      <ResidentBottomNav />
    </RequireRole>
  );
}
