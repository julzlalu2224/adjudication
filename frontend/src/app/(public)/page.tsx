import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  FileText,
  Gavel,
  ShieldCheck,
  Clock,
  Building2,
  CheckCircle2,
  CalendarDays,
  Users,
  Scale,
} from "lucide-react";

const services = [
  {
    icon: Gavel,
    title: "Adjudication management",
    desc: "End-to-end handling of construction adjudications under the Construction Act — from the first notice to the binding decision.",
  },
  {
    icon: FileText,
    title: "Document bundles",
    desc: "Structured referral and response bundles, evidence schedules, witness statements and chronologies prepared by specialists.",
  },
  {
    icon: Clock,
    title: "Deadline tracking",
    desc: "Every statutory deadline tracked in your portal with automatic reminders. Nothing slips through.",
  },
  {
    icon: ShieldCheck,
    title: "Secure client portal",
    desc: "Clients see their cases, documents and decisions — and nothing else. Strict role-based access throughout.",
  },
];

const reasons = [
  "Specialist focus on UK construction disputes",
  "Transparent, fixed-fee engagements",
  "Every case has a clear owner and timeline",
  "Secure, role-based access to documents",
  "Decisions within 28 days of referral",
  "From notice through to enforcement",
];

const steps = [
  {
    title: "Notice of Adjudication",
    desc: "The dispute is referred and a notice is served on the responding party, starting the statutory timetable.",
  },
  {
    title: "Nomination and Appointment",
    desc: "An impartial adjudicator is nominated by the relevant nominating body and formally appointed.",
  },
  {
    title: "Referral and Submissions",
    desc: "The referral, response and any reply are exchanged on a strict, court-supervised timetable.",
  },
  {
    title: "Decision",
    desc: "A binding decision is reached within 28 days of referral. Immediately enforceable in court.",
  },
];

export default function HomePage() {
  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="relative -mt-[68px] min-h-[88dvh] flex items-center overflow-hidden">
        <div aria-hidden className="absolute inset-0">
          <Image
            src="https://picsum.photos/seed/adjudication-hero/1600/900"
            alt=""
            fill
            className="object-cover object-center"
            priority
            sizes="100vw"
            quality={75}
          />
        </div>
        <div aria-hidden className="absolute inset-0 bg-background/70" />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-r from-background via-background/90 to-background/20"
        />

        <div className="relative mx-auto max-w-6xl w-full px-5 sm:px-6 pt-[calc(68px+6rem)] pb-24 sm:pt-[calc(68px+8rem)] sm:pb-32">
          <Reveal y={20} duration={0.7}>
            <div className="max-w-[600px]">
              <div className="mb-7 inline-flex items-center gap-2.5 border-l-2 border-accent pl-3">
                <span className="text-xs font-medium tracking-[0.12em] uppercase text-accent">
                  UK Construction Adjudication
                </span>
              </div>

              <h1 className="font-display text-5xl font-bold tracking-[-0.02em] leading-[1.06] text-fg sm:text-6xl lg:text-[4.25rem]">
                Construction disputes,{" "}
                <em className="not-italic text-muted">resolved clearly.</em>
              </h1>

              <p className="mt-6 max-w-[460px] text-base sm:text-lg text-muted leading-relaxed">
                From notice to binding decision, we manage every stage of your
                construction dispute on the statutory timetable — usually within
                28 days.
              </p>

              <div className="mt-9 flex flex-wrap gap-3">
                <Link href="/login">
                  <Button size="lg">
                    Start a case <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/services">
                  <Button size="lg" variant="secondary">
                    How it works
                  </Button>
                </Link>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.2} y={12} className="mt-16">
            <div className="inline-grid grid-cols-3 divide-x divide-border/50 overflow-hidden rounded-2xl border border-border/60 bg-surface/80 backdrop-blur-sm">
              {[
                { v: "28 days", l: "to a binding decision" },
                { v: "100%", l: "deadline visibility" },
                { v: "Secure", l: "role-based access" },
              ].map((s) => (
                <div key={s.l} className="px-6 py-5 sm:px-8">
                  <p className="text-xl font-semibold tracking-tight text-fg sm:text-2xl tabular-nums">
                    {s.v}
                  </p>
                  <p className="mt-1 text-xs text-muted">{s.l}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── Feature strip ────────────────────────────────────────────── */}
      <section className="border-y border-border bg-panel/60">
        <div className="mx-auto max-w-6xl px-5 py-8 sm:px-6">
          <Reveal y={8} duration={0.4}>
            <div className="flex flex-wrap items-center justify-center gap-8 sm:gap-14">
              {[
                { icon: Gavel, text: "Active cases tracked end to end" },
                { icon: CalendarDays, text: "Every statutory deadline visible" },
                { icon: Users, text: "Secure multi-party access" },
                { icon: FileText, text: "Structured document bundles" },
              ].map((f) => {
                const Icon = f.icon;
                return (
                  <div
                    key={f.text}
                    className="flex items-center gap-2.5 text-sm text-muted"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-accent" />
                    {f.text}
                  </div>
                );
              })}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── Services ─────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 py-24 sm:px-6">
        <Reveal>
          <div className="max-w-xl">
            <p className="text-xs font-medium tracking-[0.12em] uppercase text-accent">
              What we do
            </p>
            <h2 className="mt-3 font-display text-balance text-3xl font-bold tracking-tight text-fg sm:text-4xl">
              A focused platform for construction adjudication
            </h2>
            <p className="mt-4 text-muted leading-relaxed">
              Specialist case management combined with software built for the
              statutory process, so nothing is missed and every party stays
              informed.
            </p>
          </div>
        </Reveal>

        <div className="mt-12 grid gap-6 sm:grid-cols-2">
          {services.map((s, i) => {
            const Icon = s.icon;
            return (
              <Reveal key={s.title} delay={i * 0.08} y={14}>
                <div className="group h-full rounded-2xl border border-border bg-surface p-8 transition-all duration-300 hover:border-accent/25 hover:shadow-[0_4px_24px_rgba(29,78,137,0.08)]">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-subtle">
                    <Icon className="h-5 w-5 text-accent" />
                  </div>
                  <h3 className="mt-5 text-base font-semibold text-fg">
                    {s.title}
                  </h3>
                  <p className="mt-2.5 text-sm text-muted leading-relaxed">
                    {s.desc}
                  </p>
                </div>
              </Reveal>
            );
          })}
        </div>

        <Reveal delay={0.1} className="mt-6 text-right">
          <Link
            href="/services"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:text-accent/80 transition-colors"
          >
            View all services <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Reveal>
      </section>

      {/* ── Process ──────────────────────────────────────────────────── */}
      <section className="border-y border-border bg-surface">
        <div className="mx-auto max-w-6xl px-5 py-24 sm:px-6">
          <div className="grid gap-16 lg:grid-cols-[1fr_2fr]">
            <Reveal y={12}>
              <div className="lg:sticky lg:top-28 lg:self-start">
                <p className="text-xs font-medium tracking-[0.12em] uppercase text-accent">
                  The process
                </p>
                <h2 className="font-display mt-3 text-balance text-3xl font-bold tracking-tight text-fg sm:text-4xl">
                  How adjudication works
                </h2>
                <p className="mt-4 text-muted leading-relaxed text-sm">
                  A fast, binding process under the Housing Grants, Construction
                  and Regeneration Act 1996. Typically resolved within 28 days
                  of referral.
                </p>
                <Link href="/services" className="mt-6 inline-block">
                  <Button variant="secondary" size="sm">
                    Learn more <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            </Reveal>

            <div className="divide-y divide-border">
              {steps.map((s, i) => (
                <Reveal key={s.title} delay={i * 0.08} y={10}>
                  <div className="flex gap-6 py-8">
                    <div className="w-12 shrink-0 pt-0.5">
                      <span className="font-display text-3xl font-bold leading-none tracking-tight text-border">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-fg">
                        {s.title}
                      </h3>
                      <p className="mt-2 text-sm text-muted leading-relaxed">
                        {s.desc}
                      </p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Why choose us ────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 py-24 sm:px-6">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-start">
          <Reveal y={12}>
            <div>
              <p className="text-xs font-medium tracking-[0.12em] uppercase text-accent">
                Why us
              </p>
              <h2 className="font-display mt-3 text-balance text-3xl font-bold tracking-tight text-fg sm:text-4xl">
                Experienced practitioners,{" "}
                <span className="text-muted">modern platform</span>
              </h2>
              <p className="mt-4 text-muted leading-relaxed">
                We pair construction dispute expertise with software built
                specifically for adjudication, so nothing slips and everyone
                stays informed throughout the process.
              </p>
              <ul className="mt-8 grid gap-3 sm:grid-cols-2">
                {reasons.map((r) => (
                  <li key={r} className="flex items-start gap-2.5 text-sm">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    <span className="text-muted">{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          <Reveal delay={0.1} y={12}>
            <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
              <div className="relative h-48 w-full">
                <Image
                  src="https://picsum.photos/seed/construction-site/800/400"
                  alt="Construction site overview"
                  fill
                  className="object-cover object-center"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>
              <div className="p-8">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-subtle">
                  <Building2 className="h-5 w-5 text-accent" />
                </div>
                <h3 className="mt-5 text-base font-semibold text-fg">
                  For construction companies
                </h3>
                <p className="mt-3 text-sm text-muted leading-relaxed">
                  Whether you are owed payment on a final account or facing a
                  disputed variation, we guide your adjudication from start to
                  finish and you see every step in your portal.
                </p>
                <div className="mt-5 flex items-center gap-3 rounded-xl border border-border bg-panel p-4">
                  <div className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                  <p className="text-xs text-fg">
                    <span className="font-medium">Portal access</span>{" "}
                    <span className="text-muted">
                      included with every case — no chasing required.
                    </span>
                  </p>
                </div>
                <Link href="/login" className="mt-6 inline-block">
                  <Button>
                    Access the portal <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 pb-28 sm:px-6">
        <Reveal y={16}>
          <div className="relative overflow-hidden rounded-2xl">
            <div aria-hidden className="absolute inset-0">
              <Image
                src="https://picsum.photos/seed/adjudication-cta/1200/500"
                alt=""
                fill
                className="object-cover object-center"
                sizes="(max-width: 1280px) 100vw, 1280px"
              />
            </div>
            <div aria-hidden className="absolute inset-0 bg-fg/90" />

            <div className="relative px-8 py-16 text-center">
              <Scale
                className="mx-auto mb-5 h-8 w-8 text-background/40"
                aria-hidden
              />
              <h2 className="font-display text-balance text-3xl font-bold tracking-tight text-background sm:text-4xl">
                Ready to start your adjudication?
              </h2>
              <p className="mx-auto mt-4 max-w-md text-sm text-background/60 leading-relaxed">
                Log in to your client portal or contact us to discuss opening a
                new case. Most adjudications are resolved within 28 days.
              </p>
              <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link href="/login">
                  <Button
                    size="lg"
                    className="w-full bg-background text-fg hover:bg-background/90 shadow-sm sm:w-auto"
                  >
                    Log in to portal
                  </Button>
                </Link>
                <Link href="/contact">
                  <Button
                    size="lg"
                    className="w-full border border-background/20 bg-transparent text-background hover:bg-background/10 shadow-none sm:w-auto"
                  >
                    Contact us
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
