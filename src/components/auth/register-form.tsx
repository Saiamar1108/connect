"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, MailCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Alert, Field, Input } from "@/components/ui/field";
import { Button, ButtonLink } from "@/components/ui/button";

type Form = {
  full_name: string;
  student_id: string;
  email: string;
  phone: string;
  department_id: string;
  password: string;
  confirm: string;
};
const ROLL_PREFIX = "25";
const SECTIONS = ["S01", "S02", "S03", "S04", "S05"];

const empty: Form = { full_name: "", student_id: "", email: "", phone: "", department_id: "", password: "", confirm: "" };

function validate(f: Form) {
  const e: Partial<Record<keyof Form, string>> = {};
  if (f.full_name.trim().length < 3) e.full_name = "Enter your full name.";
  if (!/^[A-Z]{3,8}[0-9]{3,5}$/.test(f.student_id.trim().toUpperCase())) e.student_id = "Use letters then digits, like 25MVCAIR0003.";
  if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = "Enter a valid email address.";
  if (!/^\+?[0-9\s-]{10,15}$/.test(f.phone.trim())) e.phone = "Enter a valid mobile number.";
  if (!f.department_id) e.department_id = "Choose your section.";
  if (f.password.length < 8) e.password = "At least 8 characters.";
  else if (!/[0-9]/.test(f.password) || !/[A-Za-z]/.test(f.password)) e.password = "Use letters and at least one number.";
  if (f.confirm !== f.password) e.confirm = "Passwords don't match.";
  return e;
}

export function RegisterForm() {
  const router = useRouter();
  const [f, setF] = useState<Form>(empty);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setF((prev) => ({ ...prev, [k]: e.target.value }));
    if (errors[k]) setErrors((prev) => ({ ...prev, [k]: undefined }));
  };

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);
    const v = validate(f);
    setErrors(v);
    if (Object.keys(v).length) return;
    setLoading(true);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email: f.email.trim(),
      password: f.password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
        data: {
          full_name: f.full_name.trim(),
          student_id: ROLL_PREFIX + f.student_id.trim().toUpperCase(),
          phone: f.phone.trim(),
          department_code: f.department_id,
        },
      },
    });
    setLoading(false);
    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes("already registered")) return setServerError("An account with this email already exists. Try signing in.");
      if (msg.includes("database error")) return setServerError("That roll number is already registered. Check it or sign in instead.");
      return setServerError(error.message);
    }
    if (data.user && data.user.identities && data.user.identities.length === 0) {
      return setServerError("An account with this email already exists. Try signing in.");
    }
    if (data.session) {
      router.replace("/dashboard");
      router.refresh();
    } else {
      setSentTo(f.email.trim());
    }
  }

  if (sentTo) {
    return (
      <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="card p-8 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">
          <MailCheck className="size-7" />
        </span>
        <h2 className="mt-5 text-xl font-semibold text-ink">Check your inbox</h2>
        <p className="mt-2 text-sm text-ink-soft">
          We sent a confirmation link to <span className="font-medium text-ink">{sentTo}</span>. Open it to activate your account,
          then sign in.
        </p>
        <ButtonLink href="/login" variant="secondary" className="mt-6">
          Go to login
        </ButtonLink>
      </motion.div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {serverError && <Alert>{serverError}</Alert>}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Full name" error={errors.full_name} className="sm:col-span-2">
          <Input value={f.full_name} onChange={set("full_name")} invalid={!!errors.full_name} autoComplete="name" placeholder="Aarav Sharma" />
        </Field>
        <Field label="Roll number" error={errors.student_id}>
          <div className="flex">
            <span className="grid place-items-center rounded-l-xl border border-r-0 border-line bg-mist px-3 font-mono text-[15px] font-medium text-ink">
              {ROLL_PREFIX}
            </span>
            <Input
              value={f.student_id}
              onChange={(e) => setF((p) => ({ ...p, student_id: e.target.value.replace(/[^a-z0-9]/gi, "").toUpperCase().replace(/^25(?=[A-Z])/, "").slice(0, 13) }))}
              invalid={!!errors.student_id}
              className="rounded-l-none font-mono uppercase tracking-widest"
              placeholder="MVCAIR0003"
              inputMode="text"
              autoCapitalize="characters"
              spellCheck={false}
              aria-label="Rest of your roll number after 25"
            />
          </div>
        </Field>
        <Field label="Mobile number" error={errors.phone}>
          <Input value={f.phone} onChange={set("phone")} invalid={!!errors.phone} type="tel" autoComplete="tel" placeholder="+91 98765 43210" />
        </Field>
        <Field label="Email" error={errors.email} className="sm:col-span-2">
          <Input value={f.email} onChange={set("email")} invalid={!!errors.email} type="email" autoComplete="email" placeholder="you@student.university.edu" />
        </Field>
        <Field label="Section" error={errors.department_id} className="sm:col-span-2">
          <div role="radiogroup" aria-label="Section" className="grid grid-cols-5 gap-2">
            {SECTIONS.map((code) => {
              const on = f.department_id === code;
              return (
                <button
                  key={code}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setF((p) => ({ ...p, department_id: code }))}
                  className={
                    "h-11 rounded-xl border font-mono text-sm font-semibold transition-all active:scale-95 " +
                    (on ? "border-ink bg-ink text-saffron-400" : "border-line bg-white text-ink hover:-translate-y-0.5 hover:border-ink/30")
                  }
                >
                  {code}
                </button>
              );
            })}
          </div>
        </Field>
        <Field label="Password" error={errors.password}>
          <Input value={f.password} onChange={set("password")} invalid={!!errors.password} type="password" autoComplete="new-password" placeholder="At least 8 characters" />
        </Field>
        <Field label="Confirm password" error={errors.confirm}>
          <Input value={f.confirm} onChange={set("confirm")} invalid={!!errors.confirm} type="password" autoComplete="new-password" placeholder="Repeat password" />
        </Field>
      </div>
      <Button type="submit" loading={loading} className="w-full">
        Create account <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
      </Button>
      <p className="text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-brand-600 hover:text-brand-700">
          Sign in
        </Link>
      </p>
    </form>
  );
}
