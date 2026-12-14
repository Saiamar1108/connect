"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, FilePlus2, LayoutDashboard, ListChecks, LogOut, Menu, X } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { cn } from "@/lib/format";
import { ROLE_LABEL, type Role } from "@/lib/types";

type Item = { href: string; label: string; icon: typeof LayoutDashboard };

function navFor(role: Role): Item[] {
  switch (role) {
    case "student":
      return [
        { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
        { href: "/tickets", label: "My Tickets", icon: ListChecks },
        { href: "/grievances/new", label: "Raise Grievance", icon: FilePlus2 },
      ];
    case "success_coach":
      return [
        { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
        { href: "/tickets", label: "Assigned Tickets", icon: ListChecks },
      ];
    case "hod":
      return [
        { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
        { href: "/tickets", label: "Section Tickets", icon: ListChecks },
        { href: "/tickets?status=ESCALATED", label: "Escalated", icon: AlertTriangle },
      ];
    case "vc":
      return [
        { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
        { href: "/tickets", label: "All Grievances", icon: ListChecks },
        { href: "/tickets?status=ESCALATED", label: "Escalated", icon: AlertTriangle },
      ];
  }
}

function NavList({ items, onNavigate }: { items: Item[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  const search = useSearchParams();
  const current = pathname + (search.get("status") ? `?status=${search.get("status")}` : "");
  const isActive = (href: string) =>
    href.includes("?") ? current === href : href === "/tickets" ? pathname.startsWith("/tickets") && !search.get("status") : pathname === href;

  return (
    <nav className="space-y-1">
      {items.map((it) => {
        const active = isActive(it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            onClick={onNavigate}
            className={cn(
              "relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
              active ? "text-ink" : "text-ink-soft hover:bg-cloud hover:text-ink",
            )}
          >
            {active && (
              <motion.span
                layoutId="nav-active"
                className="absolute inset-0 -z-10 rounded-xl bg-saffron-100 ring-1 ring-saffron-200"
                transition={{ type: "spring", stiffness: 400, damping: 34 }}
              />
            )}
            <it.icon className="size-[18px]" />
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}

function UserCard({ name, role, dept }: { name: string; role: Role; dept?: string | null }) {
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <div className="rounded-2xl border border-line bg-mist p-3">
      <div className="flex items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-saffron-500 text-xs font-semibold text-ink">
          {initials || "?"}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-ink">{name || "User"}</p>
          <p className="truncate text-xs text-muted">
            {ROLE_LABEL[role]}
            {dept ? ` · ${dept}` : ""}
          </p>
        </div>
      </div>
      <form action="/auth/signout" method="post" className="mt-3">
        <button className="flex w-full items-center justify-center gap-2 rounded-lg border border-line bg-white py-2 text-xs font-medium text-ink-soft transition hover:border-red-200 hover:text-red-600">
          <LogOut className="size-3.5" /> Log out
        </button>
      </form>
    </div>
  );
}

export function Sidebar({ name, role, dept }: { name: string; role: Role; dept?: string | null }) {
  const items = navFor(role);
  const [open, setOpen] = useState(false);
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-white px-4 py-5 lg:flex">
        <Logo href="/dashboard" className="px-2" />
        <p className="mt-8 px-3 text-[11px] font-semibold tracking-[0.14em] text-muted">MENU</p>
        <div className="mt-2 flex-1">
          <NavList items={items} />
        </div>
        <UserCard name={name} role={role} dept={dept} />
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-white/85 px-4 backdrop-blur-xl lg:hidden">
        <Logo href="/dashboard" />
        <button onClick={() => setOpen(true)} className="grid size-10 place-items-center rounded-lg" aria-label="Open menu">
          <Menu className="size-5" />
        </button>
      </header>
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-ink/30 backdrop-blur-sm lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-white px-4 py-5 shadow-lift lg:hidden"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 38 }}
            >
              <div className="flex items-center justify-between px-2">
                <Logo href="/dashboard" />
                <button onClick={() => setOpen(false)} className="grid size-9 place-items-center rounded-lg" aria-label="Close menu">
                  <X className="size-5" />
                </button>
              </div>
              <div className="mt-8 flex-1">
                <NavList items={items} onNavigate={() => setOpen(false)} />
              </div>
              <UserCard name={name} role={role} dept={dept} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
