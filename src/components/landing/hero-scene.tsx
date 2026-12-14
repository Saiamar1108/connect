"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Bus, GraduationCap, Home, IndianRupee } from "lucide-react";
import { Student, type Mood } from "@/components/ui/student";
import { StatusBadge } from "@/components/ui/status-badge";
import { cn } from "@/lib/format";

const concerns = [
  { cat: "Hostel", icon: Home, text: "The Wi-Fi in Block C has been down for three days." },
  { cat: "Examination", icon: GraduationCap, text: "My internal marks for Data Structures are missing." },
  { cat: "Fees", icon: IndianRupee, text: "I was charged the exam fee twice this semester." },
  { cat: "Transport", icon: Bus, text: "The 8:10 bus from Gate 2 hasn't come all week." },
];

const pokeLines = ["Hi there!", "Raise it, we'll track it.", "Hey, that tickles!", "You'll get a ticket number."];

type Phase = "typing" | "sent";

export function HeroScene() {
  const reduce = useReducedMotion();
  const [idx, setIdx] = useState(0);
  const [run, setRun] = useState(0); // bump to restart a cycle
  const [chars, setChars] = useState(0);
  const [phase, setPhase] = useState<Phase>("typing");
  const [poke, setPoke] = useState<string | null>(null);
  const [pokes, setPokes] = useState(0);
  const c = concerns[idx];

  // typewriter → send → next concern
  useEffect(() => {
    const full = c.text.length;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let i = 0;
    const step = () => {
      i += 1;
      setChars(i);
      if (i < full) timers.push(setTimeout(step, 28 + Math.random() * 40));
      else {
        timers.push(setTimeout(() => setPhase("sent"), 650));
        timers.push(setTimeout(() => setIdx((n) => (n + 1) % concerns.length), 4200));
      }
    };
    timers.push(
      setTimeout(() => {
        setPhase("typing");
        setChars(reduce ? full : 0);
        if (reduce) {
          timers.push(setTimeout(() => setPhase("sent"), 500));
          timers.push(setTimeout(() => setIdx((n) => (n + 1) % concerns.length), 4500));
        } else timers.push(setTimeout(step, 450));
      }, 0),
    );
    return () => timers.forEach(clearTimeout);
  }, [idx, run, c.text.length, reduce]);

  const mood: Mood = phase === "sent" ? "happy" : "ask";
  const typing = phase === "typing" && chars < c.text.length;

  return (
    <div className="relative">
      <div className="relative h-[400px] sm:h-[440px]">
        {/* speech bubble */}
        <motion.div
          key={`bubble-${idx}-${run}`}
          initial={{ opacity: 0, scale: 0.85, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 20 }}
          style={{ originX: 0, originY: 1 }}
          className="absolute left-[34%] top-4 w-[62%] rounded-2xl rounded-bl-md border border-line bg-white p-4 shadow-lift sm:left-[40%] sm:w-[56%] sm:p-5"
        >
          <p className="flex items-center gap-1.5 text-xs font-medium text-brand-600">
            <c.icon className="size-3.5" /> {c.cat}
          </p>
          <p className="mt-1.5 min-h-[3em] text-[15px] leading-snug text-ink sm:text-base">
            {c.text.slice(0, chars)}
            {typing && <span className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 animate-pulse bg-ink" />}
          </p>
          <span className="absolute -bottom-[7px] left-6 size-3.5 rotate-45 border-b border-r border-line bg-white" />
        </motion.div>

        {/* stamped ticket */}
        <AnimatePresence mode="wait">
          {phase === "sent" && (
            <motion.div
              key={`ticket-${idx}-${run}`}
              initial={{ opacity: 0, x: 60, rotate: 8, scale: 1.15 }}
              animate={{ opacity: 1, x: 0, rotate: -3, scale: 1 }}
              exit={{ opacity: 0, x: -30, rotate: -10, transition: { duration: 0.25 } }}
              transition={{ type: "spring", stiffness: 320, damping: 18 }}
              className="absolute right-0 top-[45%] w-[58%] rounded-xl border-2 border-dashed border-saffron-500 bg-saffron-50 p-4 sm:w-[50%]"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[11px] font-medium tracking-wider text-brand-700">TICKET CREATED</p>
                <StatusBadge status="OPEN" />
              </div>
              <p className="mt-1 font-mono text-lg font-semibold text-ink">CON-2026-{String(42 + idx).padStart(4, "0")}</p>
              <p className="mt-0.5 text-xs text-muted">Routed to your section · just now</p>
              {/* rubber stamp */}
              <motion.span
                initial={{ scale: 2.4, opacity: 0, rotate: -24 }}
                animate={{ scale: 1, opacity: 1, rotate: -12 }}
                transition={{ delay: 0.25, type: "spring", stiffness: 500, damping: 14 }}
                className="absolute -top-4 right-2 rounded-md border-2 border-brand-600 bg-white px-2 py-0.5 font-mono text-[11px] font-bold tracking-widest text-brand-600"
              >
                RECEIVED
              </motion.span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* the student */}
        <div className="absolute bottom-0 left-0 w-[48%] sm:w-[46%]">
          <AnimatePresence>
            {poke && (
              <motion.span
                key={pokes}
                initial={{ opacity: 0, y: 8, scale: 0.8 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8 }}
                className="absolute -top-8 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-ink px-3 py-1 text-xs font-medium text-white"
              >
                {poke}
              </motion.span>
            )}
          </AnimatePresence>
          <Student
            mood={mood}
            className="w-full"
            label="A student raising their hand to share a concern. Click to say hi."
            onPoke={() => {
              const next = pokes + 1;
              setPokes(next);
              setPoke(pokeLines[next % pokeLines.length]);
              setTimeout(() => setPoke(null), 1400);
            }}
          />
          {/* floor shadow */}
          <div className="mx-auto -mt-1 h-2 w-3/4 rounded-[50%] bg-ink/10" />
        </div>
      </div>

      {/* try it */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-medium text-muted">Try a concern:</span>
        {concerns.map((x, i) => (
          <button
            key={x.cat}
            onClick={() => {
              setIdx(i);
              setRun((r) => r + 1);
            }}
            className={cn(
              "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all active:scale-95",
              i === idx ? "border-ink bg-ink text-white" : "border-line bg-white text-ink-soft hover:border-ink/40 hover:text-ink",
            )}
          >
            <x.icon className="size-3.5" />
            {x.cat}
          </button>
        ))}
      </div>
    </div>
  );
}
