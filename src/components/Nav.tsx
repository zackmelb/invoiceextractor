"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";

const LINKS = [
  { href: "/dashboard", label: "My Bills" },
  { href: "/upload", label: "Add a Bill" },
  { href: "/subscriptions", label: "Subscriptions" },
  { href: "/settings", label: "Settings" },
];

export function Nav() {
  const { data: session, status } = useSession();
  const pathname = usePathname();

  if (status !== "authenticated") return null;

  return (
    <header className="app-card border-x-0 border-t-0 sticky top-0 z-10">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link href="/dashboard" className="text-xl font-bold sm:text-2xl">
          Bill &amp; Invoice Tracker
        </Link>

        <nav aria-label="Main" className="flex flex-wrap gap-2 sm:gap-3">
          {LINKS.map((link) => {
            const active = pathname?.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={
                  "big-tap-target flex items-center rounded-lg px-4 py-2 text-base font-semibold transition-colors sm:text-lg " +
                  (active
                    ? "bg-brand-600 text-white"
                    : "bg-brand-50 text-brand-800 hover:bg-brand-100")
                }
              >
                {link.label}
              </Link>
            );
          })}
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="big-tap-target rounded-lg px-4 py-2 text-base font-semibold text-slate-600 hover:bg-slate-100 sm:text-lg"
          >
            Sign out
          </button>
        </nav>
      </div>
      {session?.user?.name && (
        <p className="mx-auto max-w-4xl px-4 pb-3 text-sm app-card-secondary sm:px-6">
          Signed in as {session.user.name}
        </p>
      )}
    </header>
  );
}
