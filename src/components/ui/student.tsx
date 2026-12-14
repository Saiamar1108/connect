"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, useSpring } from "motion/react";
import { cn } from "@/lib/format";

export type Mood = "idle" | "wave" | "ask" | "think" | "happy";

const INK = "#13203b";
const SWEATER = "#8c2822"; // deep brick red (from the swatch you picked)
const SWEATER_DARK = "#6e1d18";
const SPARK = "#b4441f"; // brick
const SKIN = "#f1c7a3";
const SKIN_SHADE = "#e3a982";

/**
 * CONNECT's student character, a flat two-colour illustration.
 * Eyes follow the pointer, blinks, breathes, and changes pose with `mood`.
 * Clicking gives a little bounce. Respects reduced motion.
 */
export function Student({
  mood = "idle",
  className,
  follow = true,
  onPoke,
  pokeable = false,
  label = "Animated student character",
}: {
  mood?: Mood;
  className?: string;
  follow?: boolean;
  onPoke?: () => void;
  /** Bounce + cheer on click even without an onPoke handler (usable from Server Components). */
  pokeable?: boolean;
  label?: string;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<SVGSVGElement>(null);
  const ex = useSpring(0, { stiffness: 260, damping: 22 });
  const ey = useSpring(0, { stiffness: 260, damping: 22 });
  const [blink, setBlink] = useState(false);
  const [boop, setBoop] = useState(0);

  // Eyes track the pointer anywhere on the page
  useEffect(() => {
    if (!follow || reduce) return;
    const onMove = (e: PointerEvent) => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height * 0.42;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const d = Math.max(1, Math.hypot(dx, dy));
      const k = Math.min(1, d / 240);
      ex.set((dx / d) * 4 * k);
      ey.set((dy / d) * 3 * k);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [follow, reduce, ex, ey]);

  // Thinking: eyes drift up and to the side
  useEffect(() => {
    if (mood === "think") {
      ex.set(3);
      ey.set(-3);
    }
  }, [mood, ex, ey]);

  // Natural, slightly irregular blinking
  useEffect(() => {
    if (reduce) return;
    let t: ReturnType<typeof setTimeout>;
    const loop = () => {
      t = setTimeout(() => {
        setBlink(true);
        setTimeout(() => setBlink(false), 130);
        loop();
      }, 2200 + Math.random() * 2600);
    };
    loop();
    return () => clearTimeout(t);
  }, [reduce]);

  const canPoke = pokeable || !!onPoke;
  const happy = mood === "happy" || boop > 0;
  const armUp = mood === "wave" || mood === "ask" || happy;

  return (
    <motion.svg
      ref={ref}
      viewBox="0 0 200 220"
      role="img"
      aria-label={label}
      className={cn("select-none overflow-visible", canPoke && "cursor-pointer", className)}
      onClick={() => {
        if (!canPoke) return;
        setBoop((b) => b + 1);
        setTimeout(() => setBoop((b) => Math.max(0, b - 1)), 1100);
        onPoke?.();
      }}
      whileHover={canPoke && !reduce ? { scale: 1.03 } : undefined}
    >
      {/* whole body: gentle breathing */}
      <motion.g
        animate={reduce ? undefined : { y: [0, -1.5, 0] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
      >
        {/* left arm: only up when celebrating */}
        <motion.g
          style={{ originX: "43px", originY: "182px" }}
          initial={false}
          animate={{ rotate: happy ? (reduce ? -8 : [-8, 6, -8]) : -160, opacity: happy ? 1 : 0 }}
          transition={happy && !reduce ? { rotate: { duration: 0.6, repeat: Infinity }, opacity: { duration: 0.15 } } : { duration: 0.35 }}
        >
          <rect x="32" y="104" width="22" height="84" rx="11" fill={SWEATER_DARK} />
          <circle cx="43" cy="100" r="13" fill={SKIN} />
        </motion.g>

        {/* right arm: wave / raise hand */}
        <motion.g
          style={{ originX: "157px", originY: "182px" }}
          initial={false}
          animate={{
            rotate: !armUp ? 160 : mood === "wave" && !reduce ? [0, 18, -6, 18, 0] : mood === "ask" && !reduce ? [0, 4, 0] : 0,
            opacity: armUp ? 1 : 0,
          }}
          transition={
            armUp && !reduce && (mood === "wave" || mood === "ask")
              ? { rotate: { duration: mood === "wave" ? 1.4 : 1.2, repeat: Infinity, repeatDelay: mood === "wave" ? 0.6 : 0.2 }, opacity: { duration: 0.15 } }
              : { type: "spring", stiffness: 200, damping: 16 }
          }
        >
          <rect x="146" y="104" width="22" height="84" rx="11" fill={SWEATER_DARK} />
          <circle cx="157" cy="100" r="13" fill={SKIN} />
          <circle cx="146" cy="104" r="5" fill={SKIN} />
        </motion.g>

        {/* torso */}
        <path d="M28 222 C28 172 60 150 100 150 C140 150 172 172 172 222 Z" fill={SWEATER} />
        <path d="M84 151 L100 171 L116 151 Z" fill="#fff" />
        <rect x="90" y="126" width="20" height="28" rx="7" fill={SKIN_SHADE} />

        {/* head: bobs on click */}
        <motion.g
          key={boop}
          initial={boop && !reduce ? { y: -8, rotate: -4 } : false}
          animate={{ y: 0, rotate: mood === "think" ? 4 : 0 }}
          style={{ originX: "100px", originY: "130px" }}
          transition={{ type: "spring", stiffness: 300, damping: 9 }}
        >
          <circle cx="58" cy="96" r="9" fill={SKIN} />
          <circle cx="142" cy="96" r="9" fill={SKIN} />
          <ellipse cx="100" cy="92" rx="42" ry="46" fill={SKIN} />
          {/* hair */}
          <path
            d="M57 94 C50 54 76 36 102 36 C132 36 152 56 145 94 C140 78 128 66 110 64 C116 72 112 76 104 70 C94 64 78 66 66 80 C62 85 59 90 57 94 Z"
            fill={INK}
          />
          {/* cheeks */}
          <circle cx="72" cy="115" r="6" fill={SKIN_SHADE} opacity=".55" />
          <circle cx="128" cy="115" r="6" fill={SKIN_SHADE} opacity=".55" />
          {/* brows */}
          <motion.g initial={false} animate={{ y: mood === "ask" || happy ? -4 : mood === "think" ? -2 : 0 }}>
            <path d="M75 80 Q84 76 92 80" stroke={INK} strokeWidth="3" strokeLinecap="round" fill="none" />
            <motion.path
              initial={false}
              animate={{ d: mood === "think" ? "M108 78 Q116 74 125 80" : "M108 80 Q116 76 125 80" }}
              stroke={INK}
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
            />
          </motion.g>
          {/* glasses */}
          <g stroke={INK} strokeWidth="2.6" fill="none">
            <circle cx="84" cy="98" r="11.5" />
            <circle cx="116" cy="98" r="11.5" />
            <path d="M95.5 97 Q100 94 104.5 97" />
          </g>
          {/* eyes */}
          {happy ? (
            <g stroke={INK} strokeWidth="3" strokeLinecap="round" fill="none">
              <path d="M79 100 Q84 94 89 100" />
              <path d="M111 100 Q116 94 121 100" />
            </g>
          ) : (
            <motion.g style={{ x: ex, y: ey }}>
              <motion.g
                initial={false}
                animate={{ scaleY: blink ? 0.1 : 1 }}
                transition={{ duration: 0.06 }}
                style={{ originX: "100px", originY: "98px" }}
              >
                <circle cx="84" cy="98" r="3.8" fill={INK} />
                <circle cx="116" cy="98" r="3.8" fill={INK} />
                <circle cx="85.3" cy="96.6" r="1.1" fill="#fff" />
                <circle cx="117.3" cy="96.6" r="1.1" fill="#fff" />
              </motion.g>
            </motion.g>
          )}
          {/* mouth */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.g key={happy ? "happy" : mood} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} style={{ originX: "100px", originY: "122px" }} transition={{ duration: 0.15 }}>
              {happy ? (
                <path d="M88 117 Q100 133 112 117 Z" fill={INK} />
              ) : mood === "ask" || mood === "wave" ? (
                <ellipse cx="100" cy="122" rx="5" ry="6" fill={INK} />
              ) : mood === "think" ? (
                <path d="M93 123 Q99 120 107 122" stroke={INK} strokeWidth="3" strokeLinecap="round" fill="none" />
              ) : (
                <path d="M91 120 Q100 127 109 120" stroke={INK} strokeWidth="3" strokeLinecap="round" fill="none" />
              )}
            </motion.g>
          </AnimatePresence>
        </motion.g>
      </motion.g>

      {/* thinking dots */}
      <AnimatePresence>
        {mood === "think" && (
          <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {[0, 1, 2].map((i) => (
              <motion.circle
                key={i}
                cx={156 + i * 11}
                cy={44 - i * 8}
                r={3 + i}
                fill={INK}
                animate={reduce ? undefined : { opacity: [0.25, 1, 0.25] }}
                transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
              />
            ))}
          </motion.g>
        )}
      </AnimatePresence>

      {/* celebration strokes */}
      <AnimatePresence>
        {happy && (
          <motion.g key={`spark-${boop}`} stroke={SPARK} strokeWidth="3.5" strokeLinecap="round">
            {[
              [30, 40, 18, 28],
              [100, 18, 100, 2],
              [170, 40, 182, 28],
              [22, 76, 6, 72],
              [178, 76, 194, 72],
            ].map(([x1, y1, x2, y2], i) => (
              <motion.line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: [0, 1, 1, 0.9] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35, delay: i * 0.04 }}
              />
            ))}
          </motion.g>
        )}
      </AnimatePresence>
    </motion.svg>
  );
}
