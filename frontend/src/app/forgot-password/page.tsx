"use client";

import { Logo } from "@/components/layout/Logo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { api } from "@/lib/api";
import Link from "next/link";
import { useState } from "react";
import { AlertCircle, ArrowLeft, CheckCircle2 } from "lucide-react";

const GENERIC_SUCCESS =
  "If an account exists for that email address, password reset instructions have been sent.";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // `message` is intentionally the SAME string whether the account exists,
  // is inactive, or doesn't exist at all — the backend never distinguishes,
  // and neither does this page.
  const [message, setMessage] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.post("/auth/forgot-password", { email });
      setMessage(data.message ?? GENERIC_SUCCESS);
    } catch (err: unknown) {
      const e2 = err as { response?: { status?: number; data?: { errors?: Record<string, string[]>; message?: string } } };
      if (e2.response?.status === 429) {
        setError("Too many attempts. Please try again shortly.");
      } else if (e2.response?.status === 422) {
        setError(e2.response.data?.errors?.email?.[0] ?? "Please enter a valid email address.");
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-background px-6 py-12">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-[380px]">
        <Link
          href="/login"
          className="group mb-8 inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-fg"
        >
          <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />{" "}
          Back to sign in
        </Link>

        <div className="mb-6 lg:hidden">
          <Logo />
        </div>

        {message ? (
          <div className="flex flex-col items-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-subtle">
              <CheckCircle2 className="h-7 w-7 text-accent" />
            </div>
            <h1 className="mt-5 font-display text-2xl font-bold tracking-tight text-fg">
              Check your email
            </h1>
            <p className="mt-2 max-w-xs text-sm text-muted leading-relaxed">
              {message}
            </p>
          </div>
        ) : (
          <>
            <div className="mb-7">
              <h1 className="font-display text-3xl font-bold tracking-tight text-fg">
                Forgot your password?
              </h1>
              <p className="mt-1.5 text-sm text-muted">
                Enter your email and we&apos;ll send you a link to reset it.
              </p>
            </div>

            {error && (
              <div className="mb-5 flex items-center gap-2 rounded-xl border border-danger/30 bg-danger/8 px-4 py-3 text-sm text-danger">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={submit} className="space-y-4">
              <Input
                id="email"
                type="email"
                label="Email address"
                placeholder="you@company.co.uk"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Button type="submit" className="w-full" size="lg" loading={loading}>
                Send reset link
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
