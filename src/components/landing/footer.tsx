import Link from "next/link";
import { Logo } from "@/components/ui/logo";

export function Footer() {
  return (
    <footer className="border-t border-line bg-white">
      <div className="container-x grid gap-10 py-14 sm:grid-cols-[2fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
            Your Voice Matters. We&apos;re Listening. The official grievance portal for students and staff.
          </p>
        </div>
        {[
          { h: "Students", l: [["Create account", "/register"], ["Student login", "/login"], ["Raise a grievance", "/grievances/new"]] },
          { h: "Tickets", l: [["Track a ticket", "/track"], ["How it works", "/#how-it-works"], ["My tickets", "/tickets"]] },
          { h: "Staff", l: [["Staff login", "/staff/login"], ["Dashboard", "/dashboard"]] },
        ].map((col) => (
          <div key={col.h}>
            <p className="text-sm font-semibold text-ink">{col.h}</p>
            <ul className="mt-3 space-y-2">
              {col.l.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="text-sm text-muted transition hover:text-brand-600">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="container-x flex flex-col justify-between gap-2 py-6 text-xs text-muted sm:flex-row">
          <p>© {new Date().getFullYear()} CONNECT. All rights reserved.</p>
          <p>Grievances are confidential and visible only to the staff handling them.</p>
        </div>
      </div>
    </footer>
  );
}
