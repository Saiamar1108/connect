"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ShieldCheck,
  BookOpen,
  Bus,
  Building2,
  CalendarCheck,
  Check,
  Copy,
  FileText,
  GraduationCap,
  HelpCircle,
  Home,
  IndianRupee,
  Paperclip,
  PenSquare,
  UploadCloud,
  UserRound,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Alert, Field, Input, Textarea } from "@/components/ui/field";
import { Button, ButtonLink } from "@/components/ui/button";
import { CATEGORIES, type Category } from "@/lib/types";
import { cn } from "@/lib/format";
import { friendlyLimitError } from "@/lib/quota";
import { Student, type Mood } from "@/components/ui/student";

const ICONS: Record<Category, typeof BookOpen> = {
  "Academic Issues": BookOpen,
  Attendance: CalendarCheck,
  Examination: PenSquare,
  Results: GraduationCap,
  "Faculty Related": UserRound,
  Fees: IndianRupee,
  Hostel: Home,
  Transport: Bus,
  Infrastructure: Building2,
  Other: HelpCircle,
};

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPT = ["application/pdf", "image/png", "image/jpeg", "image/webp", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];

type Student = { id: string; full_name: string; student_id: string | null; department: string | null; email: string; phone: string | null; year: number | null };

export function GrievanceForm({ student, initialCategory }: { student: Student; initialCategory?: Category }) {
  const [phone, setPhone] = useState(student.phone ?? "");
  const [category, setCategory] = useState<Category | "">(initialCategory ?? "");
  const [subject, setSubject] = useState("");
  const [serious, setSerious] = useState(false);
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [drag, setDrag] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [created, setCreated] = useState<{ id: string; ticket_number: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const hasErrors = Object.values(errors).some(Boolean);
  const buddy: Mood = loading ? "think" : hasErrors ? "think" : focus === "description" || focus === "subject" ? "think" : category ? "ask" : "wave";
  const buddyLine = loading
    ? "Sending it over..."
    : hasErrors
      ? "A couple of things need fixing."
      : focus === "description"
        ? "Take your time. Details help."
        : focus === "subject"
          ? "Short and clear works best."
          : category
            ? `${category}, got it.`
            : "Pick what it's about.";

  function pickFile(f: File | undefined | null) {
    if (!f) return;
    if (!ACCEPT.includes(f.type)) return setErrors((e) => ({ ...e, file: "Use a PDF, image (PNG/JPG/WebP) or Word document." }));
    if (f.size > MAX_BYTES) return setErrors((e) => ({ ...e, file: "File must be 5 MB or smaller." }));
    setErrors((e) => ({ ...e, file: "" }));
    setFile(f);
  }

  function validate() {
    const e: Record<string, string> = {};
    if (!/^\+?[0-9\s-]{10,15}$/.test(phone.trim())) e.phone = "Enter a valid mobile number.";
    if (!category) e.category = "Choose the category that fits best.";
    if (subject.trim().length < 3) e.subject = "Add a short subject (at least 3 characters).";
    if (subject.trim().length > 200) e.subject = "Keep the subject under 200 characters.";
    if (description.trim().length < 10) e.description = "Describe the issue in a little more detail (10+ characters).";
    if (description.trim().length > 5000) e.description = "Keep the description under 5000 characters.";
    if (!serious) e.serious = "Please confirm this is a serious issue.";
    return e;
  }

  async function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    setServerError(null);
    const v = validate();
    setErrors(v);
    if (Object.values(v).some(Boolean)) return;
    setLoading(true);
    const supabase = createClient();

    let attachment_path: string | null = null;
    if (file) {
      const safe = file.name.replace(/[^\w.\-]+/g, "_").slice(-80);
      const path = `${student.id}/${crypto.randomUUID()}-${safe}`;
      const { error } = await supabase.storage.from("attachments").upload(path, file, { contentType: file.type });
      if (error) {
        setLoading(false);
        return setServerError(`Attachment upload failed: ${error.message}`);
      }
      attachment_path = path;
    }

    const { data, error } = await supabase
      .from("grievances")
      .insert({
        student_id: student.id,
        category,
        subject: subject.trim(),
        description: description.trim(),
        contact_phone: phone.trim(),
        attachment_path,
        attachment_name: file?.name ?? null,
      })
      .select("id, ticket_number")
      .single();
    setLoading(false);
    if (error || !data) {
      const limit = error ? friendlyLimitError(error.message) : null;
      setServerError(limit ?? error?.message ?? "Could not submit your grievance. Please try again.");
      return window.scrollTo({ top: 0, behavior: "smooth" });
    }
    setCreated(data);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (created) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card relative mx-auto max-w-xl overflow-hidden p-8 text-center sm:p-12"
      >
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.1 }}
          className="mx-auto w-32"
        >
          <Student mood="happy" className="w-full" pokeable label="A student celebrating your submitted grievance" />
        </motion.div>
        <h2 className="relative mt-6 text-2xl font-semibold tracking-tight text-ink">Grievance submitted</h2>
        <p className="relative mt-2 text-ink-soft">We&apos;ve received your concern and routed it to your section.</p>
        <div className="relative mx-auto mt-7 max-w-sm rounded-2xl border border-dashed border-saffron-500 bg-saffron-50 p-5">
          <p className="text-xs font-medium tracking-wider text-brand-700">YOUR TICKET NUMBER</p>
          <div className="mt-2 flex items-center justify-center gap-3">
            <p className="font-mono text-2xl font-semibold text-ink">{created.ticket_number}</p>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(created.ticket_number);
                setCopied(true);
                setTimeout(() => setCopied(false), 1600);
              }}
              className="grid size-8 place-items-center rounded-lg text-brand-600 transition hover:bg-white"
              aria-label="Copy ticket number"
            >
              {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            </button>
          </div>
          <p className="mt-2 text-xs text-muted">Status: Open · Keep this number to track your ticket</p>
        </div>
        <div className="relative mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink href={`/tickets/${created.id}`}>View ticket</ButtonLink>
          <ButtonLink href="/dashboard" variant="secondary">
            Back to dashboard
          </ButtonLink>
        </div>
      </motion.div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      {/* the student buddy reacts to what you're doing */}
      <div className="flex items-end gap-3">
        <Student mood={buddy} className="w-16 shrink-0 sm:w-20" pokeable />
        <AnimatePresence mode="wait">
          <motion.p
            key={buddyLine}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="mb-4 rounded-2xl rounded-bl-md border border-line bg-white px-4 py-2 text-sm text-ink shadow-soft"
          >
            {buddyLine}
          </motion.p>
        </AnimatePresence>
      </div>
      {serverError && <Alert>{serverError}</Alert>}

      {/* CONNECT is for serious issues only */}
      <section className="card overflow-hidden">
        <div className="flex items-start gap-3 bg-ink px-6 py-4 text-paper">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-saffron-400" />
          <div>
            <h2 className="font-semibold">CONNECT is for serious issues</h2>
            <p className="mt-0.5 text-sm text-paper/70">Every ticket is reviewed by your Success Coach, your HOD and the Vice Chancellor each week.</p>
          </div>
        </div>
        <div className="grid gap-px bg-line sm:grid-cols-2">
          <div className="bg-white px-6 py-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Raise it here</p>
            <ul className="mt-2 space-y-1.5 text-sm text-ink-soft">
              {["Wi-Fi or water down for days", "Unfair treatment by a faculty member", "Wrong marks, results or attendance", "Fees charged wrongly", "Hostel safety or hygiene problems"].map((t) => (
                <li key={t} className="flex gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" /> {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-white px-6 py-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">Sort these out directly</p>
            <ul className="mt-2 space-y-1.5 text-sm text-ink-soft">
              {["A doubt about class notes or timetable", "A lost ID card or library book", "One-off small inconveniences", "Anything your class teacher can fix today"].map((t) => (
                <li key={t} className="flex gap-2">
                  <X className="mt-0.5 size-4 shrink-0 text-muted" /> {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="card p-5 sm:p-7">
        <h2 className="font-semibold text-ink">Your details</h2>
        <p className="mt-1 text-sm text-muted">Pre-filled from your account.</p>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <Field label="Student name">
            <Input value={student.full_name} disabled readOnly />
          </Field>
          <Field label="Roll number">
            <Input value={student.student_id ?? ""} disabled readOnly />
          </Field>
          <Field label="Section">
            <Input value={student.department ?? "—"} disabled readOnly />
          </Field>
          <Field label="Email">
            <Input value={student.email} disabled readOnly />
          </Field>
          <Field label="Mobile number" error={errors.phone}>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} invalid={!!errors.phone} type="tel" />
          </Field>
        </div>
      </section>

      <section className="card p-5 sm:p-7">
        <h2 className="font-semibold text-ink">Category</h2>
        <p className="mt-1 text-sm text-muted">What is your grievance about?</p>
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5" role="radiogroup" aria-label="Grievance category">
          {CATEGORIES.map((c) => {
            const Icon = ICONS[c];
            const active = category === c;
            return (
              <motion.button
                key={c}
                type="button"
                role="radio"
                aria-checked={active}
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  setCategory(c);
                  setErrors((e) => ({ ...e, category: "" }));
                }}
                className={cn(
                  "relative flex flex-col items-start gap-3 rounded-xl border p-3.5 text-left text-sm font-medium transition-all",
                  active
                    ? "border-ink bg-saffron-50 text-ink ring-4 ring-saffron-200"
                    : "border-line bg-white text-ink-soft hover:-translate-y-0.5 hover:border-brand-200 hover:text-ink",
                )}
              >
                <span className={cn("grid size-8 place-items-center rounded-lg transition-colors", active ? "bg-ink text-saffron-400" : "bg-mist text-ink-soft")}>
                  <Icon className="size-4" />
                </span>
                {c}
                <AnimatePresence>
                  {active && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      exit={{ scale: 0 }}
                      className="absolute right-2.5 top-2.5 grid size-5 place-items-center rounded-full bg-saffron-500 text-ink"
                    >
                      <Check className="size-3" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            );
          })}
        </div>
        {errors.category && <p className="mt-3 text-[13px] text-red-600">{errors.category}</p>}
      </section>

      <section className="card p-5 sm:p-7">
        <h2 className="font-semibold text-ink">Your grievance</h2>
        <div className="mt-5 space-y-5">
          <Field label="Subject" error={errors.subject}>
            <Input onFocus={() => setFocus("subject")} onBlur={() => setFocus(null)} value={subject} onChange={(e) => setSubject(e.target.value)} invalid={!!errors.subject} placeholder="e.g. Internal marks not updated for Data Structures" maxLength={200} />
          </Field>
          <Field label="Detailed description" error={errors.description}>
            <Textarea
              value={description}
              onFocus={() => setFocus("description")}
              onBlur={() => setFocus(null)}
              onChange={(e) => setDescription(e.target.value)}
              invalid={!!errors.description}
              rows={6}
              placeholder="What happened, when, and who is involved? What outcome would you like?"
              maxLength={5000}
            />
            <p className="mt-1 text-right text-xs text-muted">{description.length}/5000</p>
          </Field>

          <div>
            <label className="label">
              Attachment <span className="font-normal text-muted">(optional)</span>
            </label>
            {file ? (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3 rounded-xl border border-line bg-mist p-3.5">
                <span className="grid size-10 place-items-center rounded-lg bg-white text-brand-600 shadow-soft">
                  <FileText className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">{file.name}</p>
                  <p className="text-xs text-muted">{(file.size / 1024).toFixed(0)} KB</p>
                </div>
                <button type="button" onClick={() => setFile(null)} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-white hover:text-red-600" aria-label="Remove file">
                  <X className="size-4" />
                </button>
              </motion.div>
            ) : (
              <div
                role="button"
                tabIndex={0}
                onClick={() => fileInput.current?.click()}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && fileInput.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDrag(true);
                }}
                onDragLeave={() => setDrag(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDrag(false);
                  pickFile(e.dataTransfer.files?.[0]);
                }}
                className={cn(
                  "flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed px-6 py-9 text-center transition-all",
                  drag ? "scale-[1.01] border-saffron-500 bg-saffron-50" : "border-line hover:border-ink/30 hover:bg-mist",
                )}
              >
                <motion.span animate={{ y: drag ? -4 : 0 }} className="grid size-11 place-items-center rounded-xl bg-saffron-100 text-ink">
                  <UploadCloud className="size-5" />
                </motion.span>
                <p className="mt-3 text-sm font-medium text-ink">
                  Drag & drop a file, or <span className="text-brand-600">browse</span>
                </p>
                <p className="mt-1 text-xs text-muted">PDF, PNG, JPG, WebP or Word · up to 5 MB · stored privately</p>
              </div>
            )}
            <input ref={fileInput} type="file" className="hidden" accept={ACCEPT.join(",")} onChange={(e) => pickFile(e.target.files?.[0])} />
            {errors.file && <p className="mt-2 text-[13px] text-red-600">{errors.file}</p>}
          </div>
        </div>
      </section>

      <div>
        <label
          className={cn(
            "flex cursor-pointer items-start gap-3 rounded-2xl border bg-white p-4 transition-colors",
            serious ? "border-ink" : errors.serious ? "border-red-300" : "border-line hover:border-ink/30",
          )}
        >
          <input
            type="checkbox"
            checked={serious}
            onChange={(e) => {
              setSerious(e.target.checked);
              setErrors((x) => ({ ...x, serious: "" }));
            }}
            className="mt-0.5 size-5 shrink-0 accent-[#13203b]"
          />
          <span className="text-sm text-ink">
            <span className="font-medium">This is a serious issue.</span>{" "}
            <span className="text-ink-soft">I couldn&apos;t sort it out through my class teacher or the usual office, and it needs attention from the university.</span>
          </span>
        </label>
        {errors.serious && <p className="mt-2 text-[13px] text-red-600">{errors.serious}</p>}
      </div>

      <div className="flex flex-col-reverse items-center justify-between gap-3 sm:flex-row">
        <Link href="/dashboard" className="text-sm font-medium text-muted hover:text-ink">
          Cancel
        </Link>
        <Button type="submit" size="lg" loading={loading} className="w-full sm:w-auto">
          <Paperclip className="size-4" /> Submit grievance
        </Button>
      </div>
    </form>
  );
}
