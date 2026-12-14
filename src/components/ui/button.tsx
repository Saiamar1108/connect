import Link from "next/link";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/format";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "dark" | "saffron";
type Size = "sm" | "md" | "lg";

const base =
  "group relative inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-saffron-300 disabled:pointer-events-none disabled:opacity-55 select-none whitespace-nowrap";
const variants: Record<Variant, string> = {
  primary: "bg-ink text-paper hover:-translate-y-0.5 hover:bg-[#1f2f52] hover:shadow-lift",
  secondary: "border border-line bg-white text-ink shadow-soft hover:-translate-y-0.5 hover:border-ink/30",
  ghost: "text-ink-soft hover:bg-cloud hover:text-ink",
  danger: "bg-red-600 text-white hover:bg-red-700",
  dark: "bg-ink text-paper hover:-translate-y-0.5 hover:bg-[#1f2f52]",
  saffron: "bg-saffron-500 text-ink hover:-translate-y-0.5 hover:bg-saffron-400 hover:shadow-lift",
};
const sizes: Record<Size, string> = {
  sm: "h-9 px-3.5 text-sm",
  md: "h-11 px-5 text-[15px]",
  lg: "h-13 px-7 text-base",
};

type Common = { variant?: Variant; size?: Size; className?: string; children: React.ReactNode };

export function Button({
  variant = "primary",
  size = "md",
  className,
  loading,
  children,
  ...props
}: Common & { loading?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={cn(base, variants[variant], sizes[size], className)} disabled={loading || props.disabled} {...props}>
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  className,
  children,
  href,
  ...props
}: Common & { href: string } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  return (
    <Link href={href} className={cn(base, variants[variant], sizes[size], className)} {...props}>
      {children}
    </Link>
  );
}
