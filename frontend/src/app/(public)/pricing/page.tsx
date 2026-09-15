import type { Metadata } from "next";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import Link from "next/link";
import { Check, ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Fixed-fee adjudication management. No hourly surprises. From single cases to enterprise retainers.",
};

const tiers = [
  {
    name: "Single Case",
    price: "From £2,500",
    period: "per adjudication",
    desc: "A one-off adjudication, fully managed from notice to decision.",
    features: [
      "Notice to decision management",
      "Referral and response bundles",
      "Adjudicator nomination liaison",
      "Deadline tracking in your portal",
      "Secure client portal access",
    ],
    cta: "Start a case",
    href: "/contact",
    featured: false,
  },
  {
    name: "Retainer",
    price: "Custom",
    period: "monthly engagement",
    desc: "For contractors with recurring disputes who need priority handling and a dedicated team.",
    features: [
      "Everything in Single Case",
      "Priority case handling",
      "Multiple concurrent cases",
      "Dedicated case manager",
      "Quarterly dispute strategy reviews",
      "Preferred client response times",
    ],
    cta: "Talk to us",
    href: "/contact",
    featured: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "framework agreement",
    desc: "Multi-company groups, frameworks and organisations with complex adjudication needs.",
    features: [
      "Everything in Retainer",
      "Multi-company management",
      "Custom user roles and access",
      "SureSign integration (coming soon)",
      "SLA guarantees and onboarding",
      "Dedicated account management",
    ],
    cta: "Contact sales",
    href: "/contact",
    featured: false,
  },
];

const included = [
  "Secure client portal with live case status",
  "Document storage and sharing",
  "Statutory deadline tracking",
  "Named case manager for every case",
  "Post-decision documentation",
];

export default function PricingPage() {
  return (
    <>
      {/* ── Header ───────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 pt-10 pb-16 sm:px-6 text-center">
        <Reveal y={16}>
          <p className="text-xs font-medium tracking-[0.12em] uppercase text-accent mb-4">
            Pricing
          </p>
          <h1 className="font-display text-4xl font-bold tracking-[-0.02em] text-fg sm:text-5xl">
            Simple, transparent pricing
          </h1>
          <p className="mx-auto mt-4 max-w-md text-base text-muted leading-relaxed">
            Fixed-fee adjudication management. You know what you are paying
            before we start — no hourly billing surprises.
          </p>
        </Reveal>
      </section>

      {/* ── Tiers ────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 pb-8 sm:px-6">
        <div className="grid gap-5 lg:grid-cols-3 lg:items-stretch">
          {tiers.map((t, i) => (
            <Reveal key={t.name} delay={i * 0.08} y={14}>
              {t.featured ? (
                /* Featured tier — dark card */
                <div className="flex h-full flex-col rounded-2xl bg-fg px-8 py-9">
                  <div className="mb-1 text-xs font-medium tracking-[0.1em] uppercase text-background/50">
                    Most popular
                  </div>
                  <h3 className="text-lg font-semibold text-background">
                    {t.name}
                  </h3>
                  <p className="mt-2 font-display text-3xl font-bold tracking-tight text-background">
                    {t.price}
                  </p>
                  <p className="mt-0.5 text-xs text-background/50">{t.period}</p>
                  <p className="mt-3 text-sm text-background/60 leading-relaxed">
                    {t.desc}
                  </p>
                  <ul className="mt-7 flex-1 space-y-3">
                    {t.features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5 text-sm">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                        <span className="text-background/70">{f}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href={t.href} className="mt-8">
                    <Button className="w-full bg-background text-fg hover:bg-background/90">
                      {t.cta} <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              ) : (
                /* Standard tier */
                <div className="flex h-full flex-col rounded-2xl border border-border bg-surface px-8 py-9">
                  <h3 className="text-lg font-semibold text-fg">{t.name}</h3>
                  <p className="mt-2 font-display text-3xl font-bold tracking-tight text-fg">
                    {t.price}
                  </p>
                  <p className="mt-0.5 text-xs text-subtle">{t.period}</p>
                  <p className="mt-3 text-sm text-muted leading-relaxed">
                    {t.desc}
                  </p>
                  <ul className="mt-7 flex-1 space-y-3">
                    {t.features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5 text-sm">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                        <span className="text-muted">{f}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href={t.href} className="mt-8">
                    <Button variant="secondary" className="w-full">
                      {t.cta}
                    </Button>
                  </Link>
                </div>
              )}
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── Included in all plans ─────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-6">
        <Reveal y={12}>
          <div className="rounded-2xl border border-border bg-panel/60 px-8 py-10">
            <h3 className="text-sm font-semibold text-fg">
              Included in every engagement
            </h3>
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {included.map((item) => (
                <div key={item} className="flex items-start gap-2.5 text-sm">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <span className="text-muted">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      {/* ── FAQ / questions ──────────────────────────────────────────── */}
      <section className="border-t border-border bg-surface">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6">
          <Reveal>
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <h4 className="text-sm font-semibold text-fg">
                  What does &ldquo;fixed-fee&rdquo; mean in practice?
                </h4>
                <p className="mt-2 text-sm text-muted leading-relaxed">
                  You receive a fixed fee quote before we start. This covers
                  the entire adjudication regardless of complexity. No surprises
                  on the final invoice.
                </p>
              </div>
              <div>
                <h4 className="text-sm font-semibold text-fg">
                  Does the fee include enforcement?
                </h4>
                <p className="mt-2 text-sm text-muted leading-relaxed">
                  Enforcement proceedings (if required) are quoted separately
                  once the decision is issued. They are not always necessary and
                  we will advise you on the merits.
                </p>
              </div>
              <div>
                <h4 className="text-sm font-semibold text-fg">
                  Can I switch from Single Case to Retainer?
                </h4>
                <p className="mt-2 text-sm text-muted leading-relaxed">
                  Yes. If you have ongoing dispute volume, contact us to discuss
                  moving to a retainer arrangement after your first case
                  completes.
                </p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.1} className="mt-12 text-center">
            <p className="text-sm text-muted">
              Have a question not covered here?{" "}
              <Link
                href="/contact"
                className="font-medium text-accent underline underline-offset-2 hover:text-accent/80 transition-colors"
              >
                Contact us
              </Link>
              .
            </p>
          </Reveal>
        </div>
      </section>
    </>
  );
}
