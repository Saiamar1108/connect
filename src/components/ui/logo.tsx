import Link from "next/link";
import { cn } from "@/lib/format";

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("flex items-center", className)} aria-label="CONNECT home">
      <span className="text-[15px] font-semibold tracking-[0.18em] text-ink">CONNECT</span>
    </Link>
  );
}
