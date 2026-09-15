"use client";

import { Logo } from "@/components/layout/Logo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuthStore } from "@/store/authStore";
import { getToken } from "@/lib/api";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AlertCircle, ArrowLeft, Scale } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

const EASE = [0.16, 1, 0.3, 1] as const;

const container = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.09, delayChildren: 0.05 },
  },
};

const item = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } },
};

const demoAccounts = [
  { label: "Super Admin", initials: "SA", email: "superadmin@adjudication.local", password: "Admin@2026!" },
  { label: "Admin", initials: "A", email: "admin@adjudication.local", password: "Admin@2026!" },
  { label: "Client", initials: "C", email: "client@adjudication.local", password: "Client@2026!" },
];

// Fractal-noise grain, tiled as a background-image — breaks up flat surfaces per the design audit
const GRAIN_URL =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

function Grain({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-overlay ${className}`}
      style={{ backgroundImage: GRAIN_URL }}
    />
  );
}

function handleSpotlight(e: React.MouseEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--spot-x", `${((e.clientX - rect.left) / rect.width) * 100}%`);
  e.currentTarget.style.setProperty("--spot-y", `${((e.clientY - rect.top) / rect.height) * 100}%`);
}

export default function LoginPage() {
  const router = useRouter();
  const { login, loading } = useAuthStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (getToken()) {
      useAuthStore
        .getState()
        .fetchUser()
        .then(() => {
          const u = useAuthStore.getState().user;
          if (u) router.replace(u.role === "client" ? "/portal" : "/admin");
        });
    }
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const { redirect } = await login(email, password);
      router.replace(redirect);
    } catch (err: unknown) {
      const e = err as { response?: { status?: number; data?: { message?: string } } };
      if (e.response?.status === 429) {
        setError("Too many attempts. Please try again shortly.");
      } else {
        setError(e.response?.data?.message ?? "Login failed. Check your credentials.");
      }
    }
  }

  return (
    <div className="flex min-h-[100dvh] flex-col lg:flex-row">
      {/* ── Left brand panel ─────────────────────────────────────────── */}
      <div className="relative hidden flex-1 overflow-hidden lg:flex">
        {/* Background image with slow ken-burns drift */}
        <motion.div
          className="absolute inset-0"
          initial={{ scale: 1.06 }}
          animate={reduce ? { scale: 1.06 } : { scale: 1.16 }}
          transition={{ duration: 24, ease: "linear", repeat: Infinity, repeatType: "mirror" }}
        >
          <Image
            src="https://picsum.photos/seed/login-panel/900/1200"
            alt="Construction adjudication"
            fill
            className="object-cover object-center"
            priority
            sizes="50vw"
          />
        </motion.div>
        {/* Dark overlay */}
        <div className="absolute inset-0 bg-fg/85" />
        {/* Directional gradient for depth */}
        <div className="absolute inset-0 bg-gradient-to-br from-fg/30 via-transparent to-accent/20" />
        {/* Floating accent glow */}
        <motion.div
          aria-hidden
          className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-accent/25 blur-3xl"
          animate={
            reduce
              ? undefined
              : { x: [0, 30, 0], y: [0, 20, 0], opacity: [0.5, 0.8, 0.5] }
          }
          transition={{ duration: 12, ease: "easeInOut", repeat: Infinity }}
        />
        <Grain />

        {/* Content */}
        <motion.div
          className="relative flex flex-col justify-between p-12 w-full"
          variants={container}
          initial="hidden"
          animate="show"
        >
          {/* Top: logo */}
          <motion.div variants={item} className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-background/15 backdrop-blur-sm">
              <Scale className="h-5 w-5 text-background" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-sm font-semibold tracking-tight text-background">
                Adjudication
              </span>
              <span className="text-[11px] font-medium tracking-wide text-background/50">
                SERVICES
              </span>
            </div>
          </motion.div>

          {/* Middle: headline */}
          <div>
            <motion.p
              variants={item}
              className="text-xs font-medium tracking-[0.12em] uppercase text-background/40 mb-4"
            >
              UK Construction Adjudication
            </motion.p>
            <motion.h2
              variants={item}
              className="font-display max-w-sm text-4xl font-bold leading-[1.1] tracking-tight text-balance text-background"
            >
              Every case, deadline and document in one place.
            </motion.h2>
            <motion.p
              variants={item}
              className="mt-5 max-w-xs text-sm text-background/55 leading-relaxed"
            >
              From notice of adjudication through to enforcement — fully managed
              with a secure portal that keeps every party informed.
            </motion.p>

            {/* Trust points */}
            <motion.div variants={item} className="mt-10 grid grid-cols-3 gap-4">
              {[
                { v: "28", l: "Days to decision" },
                { v: "100%", l: "Deadline visibility" },
                { v: "Secure", l: "Role-based access" },
              ].map((s) => (
                <div key={s.l} className="border-l border-background/15 pl-3">
                  <p className="font-display text-xl font-bold text-background tabular-nums">
                    {s.v}
                  </p>
                  <p className="mt-0.5 text-xs text-background/45">{s.l}</p>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Bottom: legal */}
          <motion.p variants={item} className="text-xs text-background/30">
            © {new Date().getFullYear()} Adjudication Services Ltd. Regulated
            under HGCRA 1996.
          </motion.p>
        </motion.div>
      </div>

      {/* ── Right form panel ─────────────────────────────────────────── */}
      <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-background px-6 py-12">
        {/* Ambient depth — the flat panel needs presence, not just a solid fill */}
        <motion.div
          aria-hidden
          className="absolute -left-32 bottom-0 h-[26rem] w-[26rem] rounded-full bg-accent-subtle blur-3xl"
          animate={
            reduce
              ? undefined
              : { x: [0, 24, 0], y: [0, -16, 0] }
          }
          transition={{ duration: 14, ease: "easeInOut", repeat: Infinity }}
        />
        <Grain className="opacity-[0.025]" />

        {/* Top-right controls */}
        <div className="absolute right-4 top-4 z-10 flex items-center gap-2">
          <ThemeToggle />
        </div>

        <motion.div
          className="relative z-10 w-full max-w-[380px]"
          variants={container}
          initial="hidden"
          animate="show"
        >
          {/* Back link */}
          <motion.div variants={item}>
            <Link
              href="/"
              className="group mb-8 inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-fg"
            >
              <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />{" "}
              Back to site
            </Link>
          </motion.div>

          {/* Mobile logo */}
          <motion.div variants={item} className="mb-6 lg:hidden">
            <Logo />
          </motion.div>

          {/* Heading */}
          <motion.div variants={item} className="mb-7">
            <h1 className="font-display text-3xl font-bold tracking-tight text-fg">
              Welcome back
            </h1>
            <p className="mt-1.5 text-sm text-muted">
              Sign in to your Adjudication Services account.
            </p>
          </motion.div>

          {/* Error */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                animate={{ opacity: 1, height: "auto", marginBottom: 20 }}
                exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                transition={{ duration: 0.25, ease: EASE }}
                className="overflow-hidden"
              >
                <motion.div
                  initial={reduce ? undefined : { x: [0, -6, 6, -4, 4, 0] }}
                  transition={{ duration: 0.4, ease: "easeOut" }}
                  className="flex items-center gap-2 rounded-xl border border-danger/30 bg-danger/8 px-4 py-3 text-sm text-danger"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {error}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Form */}
          <motion.form variants={item} onSubmit={handleSubmit} className="space-y-4">
            <div className="rounded-lg transition-shadow duration-200 has-[:focus]:shadow-[0_0_0_4px_var(--color-accent-subtle)]">
              <Input
                id="email"
                type="email"
                label="Email address"
                placeholder="you@company.co.uk"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="rounded-lg transition-shadow duration-200 has-[:focus]:shadow-[0_0_0_4px_var(--color-accent-subtle)]">
              <Input
                id="password"
                type="password"
                label="Password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <div className="flex justify-end">
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-muted transition-colors hover:text-accent"
              >
                Forgot password?
              </Link>
            </div>
            <motion.div
              className="rounded-xl shadow-lg shadow-accent/10 transition-shadow duration-300 hover:shadow-xl hover:shadow-accent/25"
              whileHover={reduce ? undefined : { scale: 1.01 }}
              whileTap={reduce ? undefined : { scale: 0.98 }}
            >
              <Button type="submit" className="w-full" size="lg" loading={loading}>
                Sign in
              </Button>
            </motion.div>
          </motion.form>

          {/* Demo accounts */}
          <motion.div variants={item} className="mt-8">
            <div className="relative mb-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-background px-3 text-xs text-subtle">
                  Demo accounts
                </span>
              </div>
            </div>
            <div className="space-y-1.5">
              {demoAccounts.map((a) => (
                <motion.button
                  key={a.email}
                  type="button"
                  whileHover={reduce ? undefined : { x: 3 }}
                  whileTap={reduce ? undefined : { scale: 0.98 }}
                  onMouseMove={handleSpotlight}
                  onClick={() => {
                    setEmail(a.email);
                    setPassword(a.password);
                  }}
                  className="group relative flex w-full items-center justify-between overflow-hidden rounded-xl px-3 py-2.5 text-left text-xs cursor-pointer"
                >
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    style={{
                      background:
                        "radial-gradient(160px circle at var(--spot-x, 50%) var(--spot-y, 50%), var(--color-accent-subtle), transparent 70%)",
                    }}
                  />
                  <span className="relative z-10 flex items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent-subtle text-[10px] font-semibold tracking-wide text-accent">
                      {a.initials}
                    </span>
                    <span className="font-medium text-fg">{a.label}</span>
                  </span>
                  <span className="relative z-10 text-muted">{a.email}</span>
                </motion.button>
              ))}
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
