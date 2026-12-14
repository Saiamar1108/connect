"use client";
import { useRef } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { cn } from "@/lib/format";

const ease = [0.22, 1, 0.36, 1] as const;

/** Thin solid bar at the top that fills as the page scrolls. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 });
  return (
    <motion.div
      style={{ scaleX }}
      className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-saffron-500"
    />
  );
}

/** Words slide up out of a mask, one after another. */
export function WordReveal({
  text,
  className,
  wordClassName,
  delay = 0,
  inView = false,
}: {
  text: string;
  className?: string;
  wordClassName?: string;
  delay?: number;
  inView?: boolean;
}) {
  const words = text.split(" ");
  const show = { opacity: 1, y: 0 };
  return (
    <span className={cn("inline", className)} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom" aria-hidden>
          <motion.span
            className={cn("inline-block", wordClassName)}
            initial={{ opacity: 0, y: "100%" }}
            {...(inView ? { whileInView: show, viewport: { once: true, margin: "-60px" } } : { animate: show })}
            transition={{ duration: 0.7, delay: delay + i * 0.07, ease }}
          >
            {w}
            {i < words.length - 1 && " "}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

/** Element drifts toward the cursor and springs back on leave. */
export function Magnetic({
  children,
  strength = 0.3,
  className = "inline-block",
}: {
  children: React.ReactNode;
  strength?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const x = useSpring(0, { stiffness: 220, damping: 15 });
  const y = useSpring(0, { stiffness: 220, damping: 15 });
  return (
    <motion.div
      ref={ref}
      style={{ x, y }}
      className={className}
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== "mouse" || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * strength);
        y.set((e.clientY - (r.top + r.height / 2)) * strength);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

/** Endless horizontal ribbon that also shifts with scroll. Pauses on hover. */
export function Marquee({ items }: { items: { label: string; icon: React.ReactNode }[] }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const shift = useTransform(scrollYProgress, [0, 1], ["4%", "-8%"]);
  const row = [...items, ...items];
  return (
    <div
      ref={ref}
      className="relative overflow-hidden py-2 [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]"
    >
      <motion.div style={reduce ? undefined : { x: shift }}>
        <div className={cn("flex w-max gap-3", !reduce && "animate-[marquee_40s_linear_infinite] hover:[animation-play-state:paused]")}>
          {row.map((it, i) => (
            <span
              key={i}
              className="flex shrink-0 items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-sm font-medium text-ink-soft shadow-soft"
            >
              <span className="text-brand-500">{it.icon}</span>
              {it.label}
            </span>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
