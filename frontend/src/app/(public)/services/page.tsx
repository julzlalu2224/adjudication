import type { Metadata } from "next";
import { Reveal } from "@/components/ui/Reveal";
import { Button } from "@/components/ui/Button";
import Image from "next/image";
import Link from "next/link";
import {
  Gavel,
  FileText,
  Clock,
  ShieldCheck,
  Scale,
  Banknote,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Services",
  description:
    "End-to-end construction adjudication management — from notice of adjudication to enforcement.",
};

const services = [
  {
    icon: Gavel,
    title: "Adjudication management",
    desc: "We run the full adjudication: notice, nomination, appointment, referral, response, reply and decision — all on the statutory timetable. You focus on your business; we handle the process.",
    detail: [
      "Notice of Adjudication drafted and served",
      "Responding party correspondence managed",
      "Compliance with HGCRA 1996 timetable",
      "Adjudicator liaison throughout",
    ],
    // Construction professionals reviewing plans on site
    image: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=800&auto=format&fit=crop",
  },
  {
    icon: FileText,
    title: "Referral and response bundles",
    desc: "Professionally prepared submissions, evidence bundles, witness statements and chronologies that present your case with clarity and authority.",
    detail: [
      "Structured referral documents",
      "Evidence schedules and chronologies",
      "Witness statement preparation",
      "Response and reply drafting",
    ],
    // Legal documents and contracts being reviewed
    image: "https://images.unsplash.com/photo-1450101499163-c8848c66ca85?w=800&auto=format&fit=crop",
  },
  {
    icon: Scale,
    title: "Adjudicator nomination",
    desc: "We liaise with nominating bodies — RICS, RIBA, CIOB and others — to secure an experienced, impartial adjudicator suited to the nature of your dispute.",
    detail: [
      "Nominating body liaison",
      "Adjudicator suitability review",
      "Appointment documentation",
      "Conflict of interest checks",
    ],
    // Professional formal handshake / appointment setting
    image: "https://images.unsplash.com/photo-1521791136064-7986c2920216?w=800&auto=format&fit=crop",
  },
  {
    icon: Clock,
    title: "Deadline and timeline tracking",
    desc: "Every statutory deadline is tracked in your portal with reminders, so nothing is ever missed. The 28-day clock starts from referral — we know exactly where every case stands.",
    detail: [
      "Real-time deadline dashboard",
      "Automatic reminders before key dates",
      "Extension tracking and notices",
      "Timetable adjustments documented",
    ],
    // Project management / planning with timeline
    image: "https://images.unsplash.com/photo-1611532736597-de2d4265fba3?w=800&auto=format&fit=crop",
  },
  {
    icon: Banknote,
    title: "Payment and enforcement",
    desc: "Support with payment demands and, where required, enforcement of the adjudicator's decision through the Technology and Construction Court.",
    detail: [
      "Part 8 claim preparation",
      "TCC enforcement proceedings",
      "Payment notice advice",
      "Post-decision settlement support",
    ],
    // Judge's gavel — legal enforcement
    image: "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=800&auto=format&fit=crop",
  },
  {
    icon: ShieldCheck,
    title: "Secure client portal",
    desc: "A modern portal giving you real-time visibility of your case, documents and decisions — with strict, role-based access so information stays where it belongs.",
    detail: [
      "Live case status and timeline",
      "Document storage and sharing",
      "Role-based access controls",
      "Decision archive",
    ],
    // Laptop with professional dashboard / digital workspace
    image: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=800&auto=format&fit=crop",
  },
];

export default function ServicesPage() {
  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────────────── */}
      {/* -mt-[68px] pulls the section up behind the sticky navbar so the
          hero image is visible through the transparent nav at scroll=0 */}
      <section className="relative -mt-[68px] overflow-hidden">
        <div aria-hidden className="absolute inset-0">
          <Image
            src="https://images.unsplash.com/photo-1503387837-b154d5074bd2?w=1600&auto=format&fit=crop"
            alt=""
            fill
            className="object-cover object-center"
            priority
            sizes="100vw"
            quality={75}
          />
        </div>
        <div aria-hidden className="absolute inset-0 bg-background/78" />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-background"
        />

        {/* pt-[68px] restores the space consumed by the nav overlap */}
        <div className="relative mx-auto max-w-6xl px-5 pt-[calc(68px+7rem)] pb-28 sm:px-6 sm:pt-[calc(68px+9rem)] sm:pb-36">
          <Reveal y={20} duration={0.7}>
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-[0.12em] uppercase text-accent mb-5">
                What we do
              </p>
              <h1 className="font-display text-5xl font-bold tracking-[-0.02em] leading-[1.06] text-fg sm:text-6xl">
                End-to-end adjudication,{" "}
                <em className="not-italic text-muted">
                  delivered by specialists.
                </em>
              </h1>
              <p className="mt-6 max-w-xl text-base sm:text-lg text-muted leading-relaxed">
                Combining specialist case management with software built for the
                statutory process. Nothing is missed. Every party stays
                informed.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── Services zig-zag ─────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 py-24 sm:px-6">
        <div className="space-y-6">
          {services.map((s, i) => {
            const Icon = s.icon;
            const isEven = i % 2 === 0;
            return (
              <Reveal key={s.title} delay={0.05} y={14}>
                <div
                  className={`grid gap-0 overflow-hidden rounded-2xl border border-border bg-surface lg:grid-cols-2 ${
                    isEven ? "" : "lg:[&>*:first-child]:order-2"
                  }`}
                >
                  {/* Text */}
                  <div className="flex flex-col justify-center p-8 lg:p-12">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-subtle">
                      <Icon className="h-5 w-5 text-accent" />
                    </div>
                    <h2 className="font-display mt-5 text-2xl font-bold tracking-tight text-fg">
                      {s.title}
                    </h2>
                    <p className="mt-3 text-sm text-muted leading-relaxed">
                      {s.desc}
                    </p>
                    <ul className="mt-6 space-y-2.5">
                      {s.detail.map((d) => (
                        <li
                          key={d}
                          className="flex items-start gap-2.5 text-sm"
                        >
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                          <span className="text-muted">{d}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  {/* Image */}
                  <div className="relative min-h-56 lg:min-h-[360px]">
                    <Image
                      src={s.image}
                      alt={s.title}
                      fill
                      className="object-cover object-center"
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      quality={75}
                    />
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 pb-28 sm:px-6">
        <Reveal y={16}>
          <div className="rounded-2xl border border-border bg-surface px-8 py-14 text-center">
            <h2 className="font-display text-balance text-3xl font-bold tracking-tight text-fg">
              Ready to discuss your dispute?
            </h2>
            <p className="mx-auto mt-4 max-w-md text-sm text-muted leading-relaxed">
              Contact us to explain your situation and we will advise on the
              best route to resolution. Initial consultations are free.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/contact">
                <Button size="lg">
                  Get in touch <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/pricing">
                <Button size="lg" variant="secondary">
                  View pricing
                </Button>
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
