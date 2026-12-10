"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthContext";

export interface AdminNavLink {
  href: string;
  label: string;
  /** Optional counter shown next to the label (e.g. unresolved alerts). Hidden when 0. */
  badge?: number;
}

export interface AdminHeaderProps {
  title: string;
  links: AdminNavLink[];
}

export function AdminHeader({ title, links }: AdminHeaderProps) {
  const { user, logout } = useAuth();
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <span className="font-display text-lg font-bold text-forest">{title}</span>

        <div className="ml-auto flex items-center gap-3 text-sm">
          {user && <span className="hidden text-muted sm:inline">{user.username}</span>}
          <button
            type="button"
            onClick={logout}
            className="rounded-lg border border-line px-3 py-1.5 font-semibold hover:bg-forest-soft"
          >
            Wyloguj
          </button>
        </div>

        <nav
          aria-label="Menu panelu"
          className="-mx-4 w-full overflow-x-auto px-4 [scrollbar-width:none]"
        >
          <ul className="flex gap-1">
            {links.map((link) => {
              const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-semibold ${
                      active ? "bg-forest text-white" : "text-ink hover:bg-forest-soft"
                    }`}
                  >
                    {link.label}
                    {link.badge !== undefined && link.badge > 0 && (
                      <span
                        className="rounded-full bg-red-600 px-1.5 text-xs font-bold text-white"
                        aria-label={`${link.badge} nierozwiązanych`}
                      >
                        {link.badge}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}
