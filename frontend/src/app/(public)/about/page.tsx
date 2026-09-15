import type { Metadata } from "next";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Scale, Eye, Lock, Banknote } from "lucide-react";

export const metadata: Metadata = {
  title: "About",
  description:
    "Specialist UK construction adjudication practice. We help contractors, sub-contractors and employers resolve disputes quickly and fairly.",
};

const principles = [
  {
    icon: Scale,
    title: "Speed without shortcuts",
    desc: "We work within the statutory timetable because that is how decisions become enforceable — not because it is easy.",
  },
  {
    icon: Eye,
    title: "Transparency for every party",
    desc: "Each party to a dispute sees what they need to see, when they need to see it. No information asymmetry.",
  },
  {
    icon: Lock,
    title: "Security by default",
    desc: "Documents, decisions and correspondence are stored with strict, role-based access. Confidentiality is not optional.",
  },
  {
    icon: Banknote,
    title: "Clear, fixed-fee engagements",
    desc: "You know the cost before we start. No hourly billing surprises on top of a dispute you are already managing.",
  },
];

const stats = [
  { value: "1996", label: "Act that governs the process" },
  { value: "28", label: "Days to a binding decision" },
  { value: "100%", label: "Cases with a named case manager" },
];

export default function AboutPage() {
  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="relative -mt-[68px] overflow-hidden">
        <div aria-hidden className="absolute inset-0">
          <Image
            src="https://picsum.photos/seed/about-adjudication/1600/900"
            alt=""
            fill
            className="object-cover object-center"
            priority
            sizes="100vw"
            quality={75}
          />
        </div>
        <div aria-hidden className="absolute inset-0 bg-background/80" />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-b from-background/30 via-transparent to-background"
        />

        <div className="relative mx-auto max-w-6xl px-5 pt-[calc(68px+7rem)] pb-16 sm:px-6 sm:pt-[calc(68px+9rem)]">
          <Reveal y={20} duration={0.7}>
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-[0.12em] uppercase text-accent mb-5">
                About us
              </p>
              <h1 className="font-display text-5xl font-bold tracking-[-0.02em] leading-[1.06] text-fg sm:text-6xl">
                Adjudication built on{" "}
                <em className="not-italic text-muted">principle.</em>
              </h1>
              <p className="mt-6 max-w-xl text-base sm:text-lg text-muted leading-relaxed">
                A specialist UK construction adjudication practice. We help
                contractors, sub-contractors and employers resolve payment and
                contractual disputes quickly and fairly.
              </p>
            </div>
          </Reveal>

          {/* Stats sit inside the hero so they share the background image */}
          <Reveal y={12} delay={0.15}>
            <div className="mt-16 grid grid-cols-3 divide-x divide-border/50 sm:mt-20">
              {stats.map((s) => (
                <div key={s.label} className="px-6 pb-12 sm:px-10 sm:pb-16">
                  <p className="font-display text-3xl font-bold tracking-tight text-fg sm:text-4xl tabular-nums">
                    {s.value}
                  </p>
                  <p className="mt-1.5 text-xs text-muted">{s.label}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── Our practice ─────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 py-24 sm:px-6">
        <div className="grid gap-14 lg:grid-cols-2 lg:items-start">
          <Reveal y={12}>
            <div>
              <p className="text-xs font-medium tracking-[0.12em] uppercase text-accent">
                Our practice
              </p>
              <h2 className="font-display mt-3 text-balance text-3xl font-bold tracking-tight text-fg sm:text-4xl">
                The construction industry needed a faster route to fair
                decisions.
              </h2>
            </div>
          </Reveal>

          <Reveal delay={0.1} y={12}>
            <div className="space-y-5 text-muted leading-relaxed">
              <p>
                Adjudication exists to give the construction industry a fast
                route to a binding decision — usually within 28 days of
                referral. Our role is to manage that process end to end: serving
                notices, securing an impartial adjudicator, preparing
                submissions and tracking every deadline.
              </p>
              <p>
                We combine experienced practitioners with modern software. Every
                client gets a secure portal showing the live status of their
                case, the documents that matter, and the decisions reached —
                with strict, role-based access so information stays where it
                belongs.
              </p>
              <p>
                Whether you are owed payment on a final account or defending a
                disputed variation, we guide you through the statutory process
                without surprises.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── Principles ───────────────────────────────────────────────── */}
      <section className="border-y border-border bg-panel/50">
        <div className="mx-auto max-w-6xl px-5 py-24 sm:px-6">
          <Reveal>
            <div className="max-w-xl">
              <p className="text-xs font-medium tracking-[0.12em] uppercase text-accent">
                Our principles
              </p>
              <h2 className="font-display mt-3 text-balance text-3xl font-bold tracking-tight text-fg sm:text-4xl">
                How we approach every case
              </h2>
            </div>
          </Reveal>

          <div className="mt-12 grid gap-6 sm:grid-cols-2">
            {principles.map((p, i) => {
              const Icon = p.icon;
              return (
                <Reveal key={p.title} delay={i * 0.08} y={14}>
                  <div className="flex gap-5 rounded-2xl border border-border bg-surface p-7">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-subtle">
                      <Icon className="h-5 w-5 text-accent" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-fg">
                        {p.title}
                      </h3>
                      <p className="mt-2 text-sm text-muted leading-relaxed">
                        {p.desc}
                      </p>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Image split ──────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 py-24 sm:px-6">
        <div className="overflow-hidden rounded-2xl">
          <div className="grid lg:grid-cols-2">
            <div className="relative min-h-64 lg:min-h-[480px]">
              <Image
                src="https://picsum.photos/seed/about-team/900/700"
                alt="Adjudication professionals at work"
                fill
                className="object-cover object-center"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            </div>
            <div className="flex flex-col justify-center bg-fg px-8 py-12 lg:px-12">
              <p className="text-xs font-medium tracking-[0.12em] uppercase text-background/50">
                Our commitment
              </p>
              <h3 className="font-display mt-3 text-2xl font-bold text-background sm:text-3xl">
                Every case has a named owner and a clear timeline.
              </h3>
              <p className="mt-4 text-sm text-background/60 leading-relaxed">
                You will always know who is handling your case and what happens
                next. No chasing, no ambiguity — just a clear process visible in
                your portal at every stage.
              </p>
              <Link href="/contact" className="mt-8 inline-block">
                <Button className="bg-background text-fg hover:bg-background/90">
                  Get in touch <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
