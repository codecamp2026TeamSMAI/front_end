"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthContext";

const links = [
  { href: "/facilities", label: "Obiekty", icon: "🏟️" },
  { href: "/reservations", label: "Moje rezerwacje", icon: "🎫" },
] as const;

export function ResidentBottomNav() {
  const pathname = usePathname();
  const { logout } = useAuth();

  return (
    <nav
      aria-label="Menu główne"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto flex max-w-2xl">
        {links.map((link) => {
          const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
          return (
            <li key={link.href} className="flex-1">
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-semibold ${
                  active ? "text-forest" : "text-muted hover:text-ink"
                }`}
              >
                <span aria-hidden="true" className="text-lg leading-none">
                  {link.icon}
                </span>
                {link.label}
              </Link>
            </li>
          );
        })}
        <li className="flex-1">
          <button
            type="button"
            onClick={logout}
            className="flex min-h-14 w-full flex-col items-center justify-center gap-0.5 text-xs font-semibold text-muted hover:text-ink"
          >
            <span aria-hidden="true" className="text-lg leading-none">
              ↩
            </span>
            Wyloguj
          </button>
        </li>
      </ul>
    </nav>
  );
}
