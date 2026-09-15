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

const demoAccounts = [
  { label: "Super Admin", email: "superadmin@adjudication.local", password: "Admin@2026!" },
  { label: "Admin", email: "admin@adjudication.local", password: "Admin@2026!" },
  { label: "Client", email: "client@adjudication.local", password: "Client@2026!" },
];

export default function LoginPage() {
  const router = useRouter();
  const { login, loading } = useAuthStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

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
      const e = err as { response?: { data?: { message?: string } } };
      setError(e.response?.data?.message ?? "Login failed. Check your credentials.");
    }
  }

  return (
    <div className="flex min-h-[100dvh] flex-col lg:flex-row">
      {/* ── Left brand panel ─────────────────────────────────────────── */}
      <div className="relative hidden flex-1 lg:flex">
        {/* Background image */}
        <Image
          src="https://picsum.photos/seed/login-panel/900/1200"
          alt="Construction adjudication"
          fill
          className="object-cover object-center"
          priority
          sizes="50vw"
        />
        {/* Dark overlay */}
        <div className="absolute inset-0 bg-fg/85" />
        {/* Directional gradient for depth */}
        <div className="absolute inset-0 bg-gradient-to-br from-fg/30 via-transparent to-accent/20" />

        {/* Content */}
        <div className="relative flex flex-col justify-between p-12 w-full">
          {/* Top: logo */}
          <div className="flex items-center gap-3">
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
          </div>

          {/* Middle: headline */}
          <div>
            <p className="text-xs font-medium tracking-[0.12em] uppercase text-background/40 mb-4">
              UK Construction Adjudication
            </p>
            <h2 className="font-display max-w-sm text-4xl font-bold leading-[1.1] tracking-tight text-background">
              Every case, deadline and document in one place.
            </h2>
            <p className="mt-5 max-w-xs text-sm text-background/55 leading-relaxed">
              From notice of adjudication through to enforcement — fully managed
              with a secure portal that keeps every party informed.
            </p>

            {/* Trust points */}
            <div className="mt-10 grid grid-cols-3 gap-4">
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
            </div>
          </div>

          {/* Bottom: legal */}
          <p className="text-xs text-background/30">
            © {new Date().getFullYear()} Adjudication Services Ltd. Regulated
            under HGCRA 1996.
          </p>
        </div>
      </div>

      {/* ── Right form panel ─────────────────────────────────────────── */}
      <div className="relative flex flex-1 flex-col items-center justify-center bg-background px-6 py-12">
        {/* Top-right controls */}
        <div className="absolute right-4 top-4 flex items-center gap-2">
          <ThemeToggle />
        </div>

        <div className="w-full max-w-[380px]">
          {/* Back link */}
          <Link
            href="/"
            className="mb-8 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to site
          </Link>

          {/* Mobile logo */}
          <div className="mb-6 lg:hidden">
            <Logo />
          </div>

          {/* Heading */}
          <div className="mb-7">
            <h1 className="font-display text-3xl font-bold tracking-tight text-fg">
              Welcome back
            </h1>
            <p className="mt-1.5 text-sm text-muted">
              Sign in to your Adjudication Services account.
            </p>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-5 flex items-center gap-2 rounded-xl border border-danger/30 bg-danger/8 px-4 py-3 text-sm text-danger">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              id="email"
              type="email"
              label="Email address"
              placeholder="you@company.co.uk"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              id="password"
              type="password"
              label="Password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <Button type="submit" className="w-full" size="lg" loading={loading}>
              Sign in
            </Button>
          </form>

          {/* Demo accounts */}
          <div className="mt-8">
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
                <button
                  key={a.email}
                  onClick={() => {
                    setEmail(a.email);
                    setPassword(a.password);
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs transition-colors hover:bg-panel cursor-pointer"
                >
                  <span className="font-medium text-fg">{a.label}</span>
                  <span className="text-muted">{a.email}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
