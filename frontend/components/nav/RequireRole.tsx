"use client";

import { useEffect } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, PageSpinner } from "@/components/ui";
import { ROLE_HOME, useAuth } from "@/lib/auth/AuthContext";
import type { Role } from "@/types";

export interface RequireRoleProps {
  roles: Role[];
  children: ReactNode;
}

/**
 * Client-side guard (UX only: the backend enforces permissions).
 * Loading -> spinner, logged out -> /login, wrong role -> "Brak dostępu".
 */
export function RequireRole({ roles, children }: RequireRoleProps) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return <PageSpinner label="Sprawdzanie sesji…" />;
  }

  if (!roles.includes(user.role)) {
    return (
      <main className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Brak dostępu</h1>
        <p className="text-sm text-muted">Nie masz uprawnień do wyświetlenia tej strony.</p>
        <Link
          href={ROLE_HOME[user.role]}
          className="rounded-xl bg-forest px-4 py-2.5 font-semibold text-white hover:bg-forest/90"
        >
          Wróć do strony głównej
        </Link>
        <Button variant="secondary" onClick={logout}>
          Wyloguj i zmień konto
        </Button>
      </main>
    );
  }

  return <>{children}</>;
}
