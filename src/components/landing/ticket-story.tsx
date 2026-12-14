"use client";
import { useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring, useTransform } from "motion/react";
import { CheckCircle2, PenLine, Search } from "lucide-react";
import { TicketPreview } from "./ticket-preview";
import { StatusBadge } from "@/components/ui/status-badge";
import { Student, type Mood } from "@/components/ui/student";
import type { Status } from "@/lib/types";
import { WordReveal } from "./motion-fx";
import { cn } from "@/lib/format";

const STATUS_FOR_STEP: Status[] = ["OPEN", "IN_PROGRESS", "RESOLVED"];
const MOOD_FOR_STEP: Mood[] = ["ask", "think", "happy"];
const SAYS = ["I have a concern.", "Hmm, let me check the status.", "Sorted. Thank you!"];

const steps = [
  {
    icon: PenLine,
    title: "Raise Your Concern",
    body: "For serious issues, like Wi-Fi down for days or a problem with faculty. Pick a category, describe it and attach evidence if you have it.",
  },
  {
    icon: Search,
    title: "Track Your Ticket",
    body: "You get a unique ticket number straight away. Follow every status change and staff response in one place.",
  },
  {
    icon: CheckCircle2,
    title: "Get Your Resolution",
    body: "A Success Coach works on it, with your HOD and the Vice Chancellor's office stepping in when needed.",
  },
];

/**
 * Scroll-pinned "How it works": the section sticks to the viewport while the
 * user scrolls through it; scroll progress drives the active step and the
 * ticket card's status.
 */
export function TicketStory() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 26 });
  const [active, setActive] = useState(0);

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setActive(v < 0.34 ? 0 : v < 0.67 ? 1 : 2);
  });

  const cardRotate = useTransform(progress, [0, 0.5, 1], [-4, 0, 3]);
  const cardScale = useTransform(progress, [0, 0.15, 0.85, 1], [0.94, 1, 1, 0.97]);

  return (
    <section id="how-it-works" ref={ref} className="relative h-[240vh] bg-mist sm:h-[300vh]">
      <div className="sticky top-0 flex h-svh items-center overflow-hidden">
        <div className="container-x relative grid items-center gap-8 pt-16 lg:grid-cols-2 lg:gap-20">
          <div>
            <span className="eyebrow">How it works</span>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-[42px] sm:leading-[1.1]">
              <WordReveal text="From concern to resolution" inView />
            </h2>

            <div className="relative mt-8 sm:mt-10">
              {/* vertical progress rail */}
              <div className="absolute bottom-6 left-[23px] top-6 w-0.5 rounded bg-line">
                <motion.div style={{ scaleY: progress }} className="h-full w-full origin-top rounded bg-saffron-500" />
              </div>
              <ol className="space-y-2 sm:space-y-4">
                {steps.map((s, i) => {
                  const on = i === active;
                  const done = i < active;
                  return (
                    <li key={s.title} className="relative flex gap-5">
                      <motion.span
                        animate={{ scale: on ? 1.08 : 1 }}
                        transition={{ type: "spring", stiffness: 300, damping: 20 }}
                        className={cn(
                          "relative z-10 grid size-12 shrink-0 place-items-center rounded-2xl border transition-colors duration-500",
                          on
                            ? "border-ink bg-ink text-saffron-400"
                            : done
                              ? "border-saffron-300 bg-saffron-100 text-ink"
                              : "border-line bg-white text-muted",
                        )}
                      >
                        <s.icon className="size-5" />
                      </motion.span>
                      <div className={cn("pt-2.5 transition-opacity duration-500", on ? "opacity-100" : "opacity-45")}>
                        <p className="font-mono text-xs font-medium text-brand-600">STEP 0{i + 1}</p>
                        <h3 className="mt-0.5 text-lg font-semibold text-ink sm:text-xl">{s.title}</h3>
                        <AnimatePresence initial={false}>
                          {on && (
                            <motion.p
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.35 }}
                              className="max-w-md overflow-hidden pt-1.5 text-[15px] leading-relaxed text-ink-soft"
                            >
                              {s.body}
                            </motion.p>
                          )}
                        </AnimatePresence>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>

          {/* compact ticket strip + student for smaller screens */}
          <div className="card flex items-center gap-3 p-3 pr-4 lg:hidden">
            <Student mood={MOOD_FOR_STEP[active]} className="w-14 shrink-0" follow={false} />
            <div className="flex flex-1 items-center justify-between gap-3">
            <div>
              <p className="font-mono text-xs text-muted">TICKET</p>
              <p className="font-mono font-semibold text-ink">CON-2026-0042</p>
            </div>
            <AnimatePresence mode="wait">
              <motion.div key={active} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                <StatusBadge status={STATUS_FOR_STEP[active]} />
              </motion.div>
            </AnimatePresence>
            </div>
          </div>

          <div className="relative mx-auto hidden w-full max-w-md lg:block">
            <motion.div style={{ rotate: cardRotate, scale: cardScale }}>
              <TicketPreview step={active} chips={false} />
            </motion.div>
            {/* the student reacts to each step */}
            <div className="absolute -bottom-16 -right-12 w-32">
              <AnimatePresence mode="wait">
                <motion.span
                  key={active}
                  initial={{ opacity: 0, y: 6, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="absolute -top-9 right-0 whitespace-nowrap rounded-full bg-ink px-3 py-1 text-xs font-medium text-white"
                >
                  {SAYS[active]}
                </motion.span>
              </AnimatePresence>
              <Student mood={MOOD_FOR_STEP[active]} className="w-full" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
