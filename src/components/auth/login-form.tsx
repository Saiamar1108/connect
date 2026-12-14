"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, KeyRound, MailCheck } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { Alert, Field, Input } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/format";

/** Must match Authentication → Providers → Email → "Email OTP length" in Supabase. */
const CODE_LENGTH = 8;
const RESEND_SECONDS = 60;

/** Staff sign in with a username. Their account email is username@STAFF_DOMAIN (never emailed). */
const STAFF_DOMAIN = "staff.connect.invalid";
const toLoginEmail = (mode: "student" | "staff", value: string) => {
  const v = value.trim().toLowerCase();
  return mode === "staff" && !v.includes("@") ? `${v}@${STAFF_DOMAIN}` : v;
};

type Method = "password" | "code";

export function LoginForm({ mode }: { mode: "student" | "staff" }) {
  const router = useRouter();
  const params = useSearchParams();
  const [method, setMethod] = useState<Method>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const notice = params.get("reset") === "1" ? "Password updated. Sign in with your new password." : null;
  const linkError = params.get("error") === "link" ? "That link is invalid or has expired. Please try again." : null;

  /** Shared by both methods: block students from the staff portal, then go to the dashboard. */
  async function finish(user: User) {
    const supabase = createClient();
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    if (mode === "staff" && (!profile || profile.role === "student")) {
      await supabase.auth.signOut();
      setLoading(false);
      return setError("This account doesn't have staff access. Students should use the student login.");
    }
    const next = params.get("next");
    router.replace(next && /^\/(?![\/\\])/.test(next) ? next : "/dashboard");
    router.refresh();
  }

  async function onPassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) return setError(mode === "staff" ? "Enter your username and password." : "Enter your email and password.");
    setLoading(true);
    const { data, error } = await createClient().auth.signInWithPassword({ email: toLoginEmail(mode, email), password });
    if (error || !data.user) {
      setLoading(false);
      return setError(
        error?.message === "Email not confirmed"
          ? "Please confirm your email first — check your inbox for the link."
          : mode === "staff"
            ? "Incorrect username or password."
            : "Incorrect email or password.",
      );
    }
    await finish(data.user);
  }

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Enter a valid email address.");
    setLoading(true);
    // shouldCreateUser: false → a code only signs IN. New students still register with their roll number.
    const { error } = await createClient().auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: false } });
    setLoading(false);
    if (error) {
      const m = error.message.toLowerCase();
      if (m.includes("signups not allowed") || m.includes("not found"))
        return setError(mode === "staff" ? "No staff account uses that email." : "No account uses that email yet. Create one first.");
      if (m.includes("rate") || m.includes("seconds")) return setError("A code was sent very recently. Wait a minute, then try again.");
      return setError(error.message);
    }
    setCodeSent(true);
  }

  async function verifyCode(token: string) {
    setError(null);
    setLoading(true);
    const { data, error } = await createClient().auth.verifyOtp({ email: email.trim(), token, type: "email" });
    if (error || !data.user) {
      setLoading(false);
      setError("That code is wrong or has expired. Check the latest email, or send a new code.");
      return false;
    }
    await finish(data.user);
    return true;
  }

  const switchMethod = (m: Method) => {
    setMethod(m);
    setError(null);
    setCodeSent(false);
  };

  return (
    <div className="space-y-5">
      {notice && <Alert tone="success">{notice}</Alert>}
      {(error || linkError) && <Alert>{error ?? linkError}</Alert>}

      {/* method switch */}
      {mode === "student" && !codeSent && (
        <div role="tablist" aria-label="Sign-in method" className="relative grid grid-cols-2 rounded-xl border border-line bg-mist p-1 text-sm font-medium">
          {(["password", "code"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={method === m}
              onClick={() => switchMethod(m)}
              className={cn("relative z-10 flex h-9 items-center justify-center gap-2 rounded-lg transition-colors", method === m ? "text-paper" : "text-ink-soft hover:text-ink")}
            >
              {method === m && (
                <motion.span layoutId="login-method" className="absolute inset-0 -z-10 rounded-lg bg-ink" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
              )}
              {m === "password" ? <KeyRound className="size-4" /> : <MailCheck className="size-4" />}
              {m === "password" ? "Password" : "Email code"}
            </button>
          ))}
        </div>
      )}

      <AnimatePresence mode="wait" initial={false}>
        {method === "password" ? (
          <motion.form
            key="password"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 12 }}
            transition={{ duration: 0.2 }}
            onSubmit={onPassword}
            className="space-y-5"
            noValidate
          >
            <EmailField mode={mode} email={email} setEmail={setEmail} />
            <Field label="Password">
              <Input type="password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </Field>
            <div className="flex justify-end">
              {mode === "student" ? (
                <Link href="/forgot-password" className="text-sm font-medium text-brand-600 hover:text-brand-700">
                  Forgot password?
                </Link>
              ) : (
                <p className="text-sm text-muted">Forgot it? Ask the administrator to reset it.</p>
              )}
            </div>
            <Button type="submit" loading={loading} className="w-full">
              Sign in <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Button>
          </motion.form>
        ) : !codeSent ? (
          <motion.form
            key="code-email"
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.2 }}
            onSubmit={sendCode}
            className="space-y-5"
            noValidate
          >
            <EmailField mode={mode} email={email} setEmail={setEmail} />
            <p className="text-sm text-muted">We&apos;ll email you an {CODE_LENGTH}-digit code. No password needed.</p>
            <Button type="submit" loading={loading} className="w-full">
              Email me a code <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Button>
          </motion.form>
        ) : (
          <motion.div
            key="code-enter"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }}
            className="space-y-5"
          >
            <div className="flex items-start gap-3 rounded-2xl border border-saffron-300 bg-saffron-50 p-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-saffron-500 text-ink">
                <MailCheck className="size-[18px]" />
              </span>
              <p className="text-sm text-ink">
                We sent a code to <span className="font-semibold">{email.trim()}</span>. It expires in an hour.
              </p>
            </div>
            <CodeBoxes length={CODE_LENGTH} disabled={loading} onComplete={verifyCode} />
            <div className="flex items-center justify-between text-sm">
              <button
                type="button"
                onClick={() => {
                  setCodeSent(false);
                  setError(null);
                }}
                className="inline-flex items-center gap-1.5 font-medium text-ink-soft hover:text-ink"
              >
                <ArrowLeft className="size-4" /> Change email
              </button>
              <ResendButton onResend={() => sendCode()} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <p className="text-center text-sm text-muted">
        {mode === "staff" ? (
          <>
            Student?{" "}
            <Link href="/login" className="font-medium text-brand-600 hover:text-brand-700">
              Use the student login
            </Link>
          </>
        ) : (
          <>
            New here?{" "}
            <Link href="/register" className="font-medium text-brand-600 hover:text-brand-700">
              Create an account
            </Link>{" "}
            · Staff?{" "}
            <Link href="/staff/login" className="font-medium text-brand-600 hover:text-brand-700">
              Staff login
            </Link>
          </>
        )}
      </p>
    </div>
  );
}

function EmailField({ mode, email, setEmail }: { mode: "student" | "staff"; email: string; setEmail: (v: string) => void }) {
  if (mode === "staff")
    return (
      <Field label="Username">
        <Input
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="ankitha"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </Field>
    );
  return (
    <Field label="Student email">
      <Input
        type="email"
        autoComplete="email"
        placeholder="you@student.university.edu"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
    </Field>
  );
}

/** One box per digit: auto-advance, backspace goes back, paste fills all, submits when full. */
function CodeBoxes({ length, disabled, onComplete }: { length: number; disabled: boolean; onComplete: (code: string) => Promise<boolean> }) {
  const [digits, setDigits] = useState<string[]>(() => Array(length).fill(""));
  const [shake, setShake] = useState(0);
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const reduce = useReducedMotion();

  useEffect(() => {
    refs.current[0]?.focus();
  }, []);

  async function commit(next: string[]) {
    setDigits(next);
    if (next.every((d) => d !== "")) {
      const ok = await onComplete(next.join(""));
      if (!ok) {
        setShake((s) => s + 1);
        setDigits(Array(length).fill(""));
        requestAnimationFrame(() => refs.current[0]?.focus());
      }
    }
  }

  function fillFrom(i: number, text: string) {
    const clean = text.replace(/\D/g, "").slice(0, length - i);
    if (!clean) return;
    const next = [...digits];
    clean.split("").forEach((d, k) => (next[i + k] = d));
    refs.current[Math.min(i + clean.length, length - 1)]?.focus();
    void commit(next);
  }

  return (
    <motion.div
      key={shake}
      animate={shake && !reduce ? { x: [0, -10, 10, -6, 6, 0] } : undefined}
      transition={{ duration: 0.4 }}
      className="flex justify-between gap-1.5 sm:gap-2"
      role="group"
      aria-label={`${length}-digit code`}
    >
      {digits.map((d, i) => (
        <motion.input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={d}
          disabled={disabled}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={`Digit ${i + 1}`}
          maxLength={length}
          animate={d && !reduce ? { scale: [1, 1.12, 1] } : { scale: 1 }}
          transition={{ duration: 0.18 }}
          onChange={(e) => {
            const v = e.target.value;
            if (v.length > 1) return fillFrom(i, v); // autofill or fast typing
            const digit = v.replace(/\D/g, "");
            const next = [...digits];
            next[i] = digit;
            if (digit && i < length - 1) refs.current[i + 1]?.focus();
            void commit(next);
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !digits[i] && i > 0) {
              refs.current[i - 1]?.focus();
              const next = [...digits];
              next[i - 1] = "";
              setDigits(next);
            }
            if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
            if (e.key === "ArrowRight" && i < length - 1) refs.current[i + 1]?.focus();
          }}
          onPaste={(e) => {
            e.preventDefault();
            fillFrom(i, e.clipboardData.getData("text"));
          }}
          onFocus={(e) => e.target.select()}
          className={cn(
            "h-12 w-full min-w-0 rounded-xl border bg-white text-center font-mono text-lg font-semibold text-ink outline-none transition-colors sm:h-14 sm:text-xl",
            d ? "border-ink" : "border-line",
            "focus:border-ink focus:ring-4 focus:ring-saffron-200 disabled:opacity-60",
          )}
        />
      ))}
    </motion.div>
  );
}

function ResendButton({ onResend }: { onResend: () => Promise<void> | void }) {
  const [left, setLeft] = useState(RESEND_SECONDS);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  return (
    <button
      type="button"
      disabled={left > 0}
      onClick={async () => {
        await onResend();
        setLeft(RESEND_SECONDS);
      }}
      className="font-medium text-brand-600 hover:text-brand-700 disabled:cursor-not-allowed disabled:text-muted"
    >
      {left > 0 ? `Resend in ${left}s` : "Send a new code"}
    </button>
  );
}
