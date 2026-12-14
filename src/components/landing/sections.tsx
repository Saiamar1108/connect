"use client";
import { useState } from "react";
import { motion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  Bus,
  CalendarCheck,
  Eye,
  FileText,
  GraduationCap,
  HelpCircle,
  Home,
  IndianRupee,
  MessagesSquare,
  PenSquare,
  Timer,
  UserRound,
} from "lucide-react";
import { Magnetic, Marquee, WordReveal } from "./motion-fx";
import { Reveal, staggerChild, staggerParent } from "@/components/ui/reveal";
import { Counter } from "@/components/ui/counter";
import { ButtonLink } from "@/components/ui/button";
import { Student, type Mood } from "@/components/ui/student";

function SectionHead({ eyebrow, title, sub }: { eyebrow: string; title: string; sub: string }) {
  return (
    <Reveal className="max-w-2xl">
      <span className="eyebrow">{eyebrow}</span>
      <h2 className="mt-4 text-3xl font-semibold tracking-[-0.035em] text-ink sm:text-[44px] sm:leading-[1.08]">
        <WordReveal text={title} inView />
      </h2>
      <p className="mt-4 text-lg text-ink-soft">{sub}</p>
    </Reveal>
  );
}

const features = [
  { icon: FileText, title: "Easy grievance submission", body: "A guided form with categories, auto-filled details and drag-and-drop attachments." },
  { icon: Eye, title: "Transparent ticket tracking", body: "See exactly where your ticket is, who is handling it and every change along the way." },
  { icon: MessagesSquare, title: "Direct communication", body: "Talk to the staff member handling your case in a conversation attached to the ticket." },
  { icon: Timer, title: "Timely resolution", body: "Unresolved issues escalate from Success Coach to HOD to the Vice Chancellor." },
];

export function Features() {
  return (
    <section className="py-24 sm:py-32">
      <div className="container-x">
        <SectionHead
          eyebrow="Features"
          title="Built for students. Trusted by staff."
          sub="Everything you need to be heard, and nothing you don't."
        />
        <motion.div
          variants={staggerParent}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-80px" }}
          className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2"
        >
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              variants={staggerChild}
              className="group relative bg-white p-8 transition-colors duration-300 hover:bg-mist sm:p-10"
            >
              <div className="flex items-start justify-between">
                <span className="grid size-11 place-items-center rounded-xl border border-line bg-white text-brand-600 transition-all duration-300 group-hover:-rotate-6 group-hover:border-ink group-hover:bg-ink group-hover:text-saffron-400">
                  <f.icon className="size-5" />
                </span>
                <span className="font-mono text-sm text-muted transition-colors group-hover:text-brand-600">0{i + 1}</span>
              </div>
              <h3 className="mt-8 text-xl font-semibold tracking-tight text-ink">{f.title}</h3>
              <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-ink-soft">{f.body}</p>
              {/* underline that draws in on hover */}
              <span className="absolute bottom-0 left-0 h-0.5 w-full origin-left scale-x-0 bg-saffron-500 transition-transform duration-500 group-hover:scale-x-100" />
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

export function Stats({ stats }: { stats: { total: number; resolved: number; departments: number } | null }) {
  if (!stats) return null; // no database connected yet: hide rather than show empty numbers
  const rate = stats.total > 0 ? Math.round((stats.resolved / stats.total) * 100) : 0;
  const items = [
    { label: "Grievances raised", value: stats.total, suffix: "" },
    { label: "Grievances resolved", value: stats.resolved, suffix: "" },
    { label: "Resolution rate", value: rate, suffix: "%" },
    { label: "Sections connected", value: stats.departments, suffix: "" },
  ];
  return (
    <section className="pb-24 sm:pb-32">
      <div className="container-x">
        <Reveal className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line lg:grid-cols-4">
          {items.map((it) => (
            <div key={it.label} className="bg-white p-8">
              <p className="text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
                <Counter value={it.value} suffix={it.suffix} />
              </p>
              <p className="mt-2 text-sm text-muted">{it.label}</p>
            </div>
          ))}
        </Reveal>
        <p className="mt-3 text-xs text-muted">Live figures from the CONNECT database.</p>
      </div>
    </section>
  );
}

const ribbon = [
  { label: "Academic Issues", icon: <BookOpen className="size-4" /> },
  { label: "Attendance", icon: <CalendarCheck className="size-4" /> },
  { label: "Examination", icon: <PenSquare className="size-4" /> },
  { label: "Results", icon: <GraduationCap className="size-4" /> },
  { label: "Faculty Related", icon: <UserRound className="size-4" /> },
  { label: "Fees", icon: <IndianRupee className="size-4" /> },
  { label: "Hostel", icon: <Home className="size-4" /> },
  { label: "Transport", icon: <Bus className="size-4" /> },
  { label: "Infrastructure", icon: <Building2 className="size-4" /> },
  { label: "Anything else", icon: <HelpCircle className="size-4" /> },
];

export function CategoryRibbon() {
  return (
    <section className="border-y border-line bg-white py-8">
      <p className="mb-4 text-center text-xs font-semibold uppercase tracking-[0.14em] text-muted">Raise a grievance about</p>
      <Marquee items={ribbon} />
    </section>
  );
}

export function CallToAction() {
  const [mood, setMood] = useState<Mood>("wave");
  return (
    <section className="pb-24 sm:pb-32">
      <Reveal className="container-x">
        <div className="relative grid items-end overflow-hidden rounded-3xl bg-ink sm:grid-cols-[1.4fr_1fr]">
          <div className="px-7 py-14 sm:px-14 sm:py-16">
            <h2 className="text-3xl font-semibold tracking-[-0.035em] text-white sm:text-[44px] sm:leading-[1.08]">
              <WordReveal text="Something not right? Tell us." inView />
            </h2>
            <p className="mt-4 max-w-md text-lg text-white/70">
              Create your account with your student email and raise your first grievance in minutes.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Magnetic className="block sm:inline-block">
                <ButtonLink
                  href="/register"
                  size="lg"
                  variant="saffron"
                  className="w-full sm:w-auto"
                  onMouseEnter={() => setMood("happy")}
                  onMouseLeave={() => setMood("wave")}
                >
                  Create Account <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </ButtonLink>
              </Magnetic>
              <ButtonLink
                href="/staff/login"
                variant="ghost"
                size="lg"
                className="border border-paper/25 !text-paper hover:!bg-paper/10"
                onMouseEnter={() => setMood("think")}
                onMouseLeave={() => setMood("wave")}
              >
                Staff sign in <ArrowUpRight className="size-4" />
              </ButtonLink>
            </div>
          </div>
          <div className="relative mx-auto mt-2 w-56 sm:mr-10 sm:w-64">
            {/* light arch so the character reads on the dark panel */}
            <div className="absolute inset-x-2 bottom-0 top-8 rounded-t-full bg-paper" />
            <Student mood={mood} className="relative w-full" onPoke={() => setMood("happy")} label="A student waving. They cheer when you hover Create Account." />
          </div>
        </div>
      </Reveal>
    </section>
  );
}
