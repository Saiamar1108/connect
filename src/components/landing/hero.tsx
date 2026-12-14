"use client";
import { useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { ArrowRight, Search } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { HeroScene } from "./hero-scene";
import { Magnetic, WordReveal } from "./motion-fx";

const ease = [0.22, 1, 0.36, 1] as const;

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const ySceneRaw = useTransform(scrollYProgress, [0, 1], [0, 60]);
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, 0.3]);

  return (
    <section id="home" ref={ref} className="relative overflow-hidden pt-28 pb-16 sm:pt-36 lg:min-h-[100svh] lg:pb-24">
      <div className="dot-bg absolute inset-x-0 top-0 -z-10 h-[70%] [mask-image:linear-gradient(to_bottom,black_10%,transparent)]" />

      <div className="container-x grid items-center gap-14 lg:grid-cols-[1.05fr_1fr]">
        <motion.div style={{ opacity: fade }}>
          <motion.p
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, ease }}
            className="eyebrow"
          >
            University grievance portal
          </motion.p>
          <h1 className="mt-6 text-[46px] font-semibold leading-[1.02] tracking-[-0.04em] text-ink sm:text-6xl lg:text-[76px]">
            <span className="block">
              <WordReveal text="Your Voice Matters." delay={0.05} />
            </span>
            <span className="relative inline-block text-brand-600">
              <WordReveal text="We're Listening." delay={0.3} />
              {/* hand-drawn underline */}
              <svg aria-hidden viewBox="0 0 300 20" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3 w-full sm:h-4">
                <motion.path
                  d="M4 13 C 70 5, 140 4, 190 9 S 270 15, 296 7"
                  fill="none"
                  stroke="#f2a900"
                  strokeWidth="5"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.9, delay: 0.95, ease }}
                />
              </svg>
            </span>
          </h1>
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.35, ease }}
            className="mt-8 max-w-lg text-lg leading-relaxed text-ink-soft"
          >
            A simple and transparent way to raise your concerns, track your grievances and connect with the people who
            can make a difference.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.45, ease }}
            className="mt-9 flex flex-col gap-3 sm:flex-row"
          >
            <Magnetic className="block sm:inline-block">
              <ButtonLink href="/grievances/new" size="lg" className="w-full sm:w-auto">
                Raise a Grievance
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </ButtonLink>
            </Magnetic>
            <ButtonLink href="/track" variant="secondary" size="lg">
              <Search className="size-4" />
              Track Your Ticket
            </ButtonLink>
          </motion.div>
          <motion.ul
            initial="hidden"
            animate="show"
            variants={{ show: { transition: { staggerChildren: 0.08, delayChildren: 0.7 } } }}
            className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted"
          >
            {["Confidential", "Every status change recorded", "Replies from real staff"].map((t) => (
              <motion.li
                key={t}
                variants={{ hidden: { opacity: 0, y: 6 }, show: { opacity: 1, y: 0 } }}
                className="flex items-center gap-2"
              >
                <span className="size-1.5 rounded-full bg-saffron-500" />
                {t}
              </motion.li>
            ))}
          </motion.ul>
        </motion.div>

        <motion.div style={{ y: ySceneRaw }} className="mx-auto w-full max-w-lg">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.2, ease }}>
            <HeroScene />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
