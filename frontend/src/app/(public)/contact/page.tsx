"use client";

import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { Reveal } from "@/components/ui/Reveal";
import { Mail, MapPin, Phone, CheckCircle2, Clock } from "lucide-react";
import { useState } from "react";

export default function ContactPage() {
  const [sent, setSent] = useState(false);

  return (
    <>
      {/* ── Header ───────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 pt-10 pb-14 sm:px-6">
        <Reveal y={16}>
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.12em] uppercase text-accent mb-4">
              Contact
            </p>
            <h1 className="font-display text-4xl font-bold tracking-[-0.02em] text-fg sm:text-5xl">
              Start the conversation
            </h1>
            <p className="mt-4 text-base text-muted leading-relaxed">
              Discuss a new case or ask about the adjudication process. We
              typically respond within one working day.
            </p>
          </div>
        </Reveal>
      </section>

      {/* ── Main grid ────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 pb-28 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:items-start">
          {/* Left — contact info */}
          <Reveal y={12}>
            <div className="space-y-8">
              {/* Contact details */}
              <div className="space-y-4">
                {[
                  {
                    icon: Mail,
                    label: "Email",
                    value: "office@adjudicationservices.co.uk",
                    href: "mailto:office@adjudicationservices.co.uk",
                  },
                  {
                    icon: Phone,
                    label: "Phone",
                    value: "+44 (0)20 7946 0831",
                    href: "tel:+442079460831",
                  },
                  {
                    icon: MapPin,
                    label: "Office",
                    value: "London, United Kingdom",
                    href: null,
                  },
                ].map((c) => {
                  const Icon = c.icon;
                  return (
                    <div key={c.label} className="flex items-start gap-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-subtle">
                        <Icon className="h-4.5 w-4.5 text-accent" />
                      </div>
                      <div className="pt-1">
                        <p className="text-xs font-medium tracking-wide uppercase text-subtle">
                          {c.label}
                        </p>
                        {c.href ? (
                          <a
                            href={c.href}
                            className="mt-0.5 text-sm font-medium text-fg hover:text-accent transition-colors"
                          >
                            {c.value}
                          </a>
                        ) : (
                          <p className="mt-0.5 text-sm text-fg">{c.value}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Response time indicator */}
              <div className="rounded-xl border border-border bg-panel p-5">
                <div className="flex items-center gap-2.5 mb-2">
                  <Clock className="h-4 w-4 text-accent" />
                  <p className="text-sm font-medium text-fg">
                    Response time
                  </p>
                </div>
                <p className="text-sm text-muted leading-relaxed">
                  We respond to all new enquiries within one working day.
                  Urgent matters can be discussed by phone.
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  <span className="text-xs text-muted">
                    Currently accepting new cases
                  </span>
                </div>
              </div>

              {/* What to tell us */}
              <div>
                <p className="text-xs font-medium tracking-[0.12em] uppercase text-subtle mb-3">
                  What to include
                </p>
                <ul className="space-y-2 text-sm text-muted">
                  {[
                    "A brief description of the dispute",
                    "Contract type and approximate value",
                    "Whether you are the referring or responding party",
                    "Any key dates or deadlines already in play",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-border" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Reveal>

          {/* Right — form */}
          <Reveal delay={0.1} y={12}>
            <div className="rounded-2xl border border-border bg-surface p-8 lg:p-10">
              {sent ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-subtle">
                    <CheckCircle2 className="h-7 w-7 text-accent" />
                  </div>
                  <h3 className="mt-5 text-lg font-semibold text-fg">
                    Message received
                  </h3>
                  <p className="mt-2 max-w-xs text-sm text-muted leading-relaxed">
                    We will reply within one working day. If your matter is
                    urgent, call us directly.
                  </p>
                </div>
              ) : (
                <form
                  className="space-y-5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    setSent(true);
                  }}
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                      id="name"
                      label="Your name"
                      placeholder="Thomas Whitfield"
                      required
                    />
                    <Input
                      id="company"
                      label="Company (optional)"
                      placeholder="Whitfield Contractors Ltd"
                    />
                  </div>
                  <Input
                    id="email"
                    type="email"
                    label="Email address"
                    placeholder="t.whitfield@whitfieldcontracts.co.uk"
                    required
                  />
                  <Input
                    id="phone"
                    type="tel"
                    label="Phone (optional)"
                    placeholder="+44 (0)7700 900 847"
                  />
                  <Input
                    id="subject"
                    label="Subject"
                    placeholder="New adjudication — payment dispute"
                  />
                  <Textarea
                    id="message"
                    label="Message"
                    rows={5}
                    placeholder="Briefly describe your dispute and any key dates…"
                    required
                  />
                  <Button type="submit" className="w-full">
                    Send message
                  </Button>
                  <p className="text-center text-xs text-subtle">
                    This is a demo form — submissions are not stored or processed.
                  </p>
                </form>
              )}
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
