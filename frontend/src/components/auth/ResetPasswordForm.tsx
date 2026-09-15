"use client";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { api } from "@/lib/api";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { AlertCircle, ArrowLeft, CheckCircle2, ShieldAlert } from "lucide-react";

export function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const email = searchParams.get("email");

  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  // The link is meaningless without both parameters — don't offer a form
  // that can only ever fail server-side.
  if (!token || !email) {
    return (
      <div className="flex flex-col items-center text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-danger/10">
          <ShieldAlert className="h-7 w-7 text-danger" />
        </div>
        <h1 className="mt-5 font-display text-2xl font-bold tracking-tight text-fg">
          Invalid reset link
        </h1>
        <p className="mt-2 max-w-xs text-sm text-muted leading-relaxed">
          This password reset link is missing or incomplete. Please request a
          new one.
        </p>
        <Link href="/forgot-password" className="mt-6">
          <Button variant="secondary">Request a new link</Button>
        </Link>
      </div>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.post("/auth/reset-password", {
        email,
        token,
        password,
        password_confirmation: passwordConfirmation,
      });
      setDone(true);
    } catch (err: unknown) {
      const e2 = err as {
        response?: { status?: number; data?: { errors?: Record<string, string[]>; message?: string } };
      };
      if (e2.response?.status === 429) {
        setError("Too many attempts. Please try again shortly.");
      } else if (e2.response?.status === 422) {
        setError(
          e2.response.data?.errors?.password?.[0] ??
            e2.response.data?.message ??
            "This password reset link is invalid or unavailable."
        );
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="flex flex-col items-center text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-subtle">
          <CheckCircle2 className="h-7 w-7 text-accent" />
        </div>
        <h1 className="mt-5 font-display text-2xl font-bold tracking-tight text-fg">
          Password reset
        </h1>
        <p className="mt-2 max-w-xs text-sm text-muted leading-relaxed">
          Your password has been changed. Please sign in with your new password.
        </p>
        <Link href="/login" className="mt-6">
          <Button>Return to sign in</Button>
        </Link>
      </div>
    );
  }

  return (
    <>
      <Link
        href="/login"
        className="group mb-8 inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-fg"
      >
        <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />{" "}
        Back to sign in
      </Link>

      <div className="mb-7">
        <h1 className="font-display text-3xl font-bold tracking-tight text-fg">
          Reset your password
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          Choose a new password for <span className="font-medium text-fg">{email}</span>.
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
          id="password"
          type="password"
          label="New password"
          autoComplete="new-password"
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <Input
          id="password_confirmation"
          type="password"
          label="Confirm new password"
          autoComplete="new-password"
          minLength={8}
          value={passwordConfirmation}
          onChange={(e) => setPasswordConfirmation(e.target.value)}
          required
        />
        <Button type="submit" className="w-full" size="lg" loading={loading}>
          Reset password
        </Button>
      </form>
    </>
  );
}
