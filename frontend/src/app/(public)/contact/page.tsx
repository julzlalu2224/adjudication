"use client";

import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { api } from "@/lib/api";
import { AlertCircle, Mail, MapPin, Phone, Check, CheckCircle2, Clock } from "lucide-react";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

const EASE = [0.16, 1, 0.3, 1] as const;

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};

const item = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
};

const contactDetails = [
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
];

const included = [
  "A brief description of the dispute",
  "Contract type and approximate value",
  "Whether you are the referring or responding party",
  "Any key dates or deadlines already in play",
];

// Fractal-noise grain — breaks up the flat page background
const GRAIN_URL =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

function handleSpotlight(e: React.MouseEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--spot-x", `${((e.clientX - rect.left) / rect.width) * 100}%`);
  e.currentTarget.style.setProperty("--spot-y", `${((e.clientY - rect.top) / rect.height) * 100}%`);
}

export default function ContactPage() {
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reduce = useReducedMotion();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSending(true);
    setError(null);

    const form = new FormData(e.currentTarget);
    const payload = {
      name: form.get("name"),
      company: form.get("company") || null,
      email: form.get("email"),
      phone: form.get("phone") || null,
      subject: form.get("subject") || null,
      message: form.get("message"),
    };

    try {
      await api.post("/contact", payload);
      setSent(true);
    } catch (err: unknown) {
      const e2 = err as {
        response?: { status?: number; data?: { errors?: Record<string, string[]>; message?: string } };
      };
      if (e2.response?.status === 429) {
        setError("Too many attempts. Please try again shortly.");
      } else if (e2.response?.status === 422) {
        const firstError = Object.values(e2.response.data?.errors ?? {})[0]?.[0];
        setError(firstError ?? "Please check the form and try again.");
      } else {
        setError(
          e2.response?.data?.message ??
            "Sorry, your message could not be sent right now. Please try again shortly or contact us by phone."
        );
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      {/* ── Header ───────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.04] mix-blend-overlay"
          style={{ backgroundImage: GRAIN_URL }}
        />
        <motion.div
          aria-hidden
          className="absolute -left-40 -top-32 h-[28rem] w-[28rem] rounded-full bg-accent-subtle blur-3xl"
          animate={reduce ? undefined : { x: [0, 26, 0], y: [0, 14, 0] }}
          transition={{ duration: 16, ease: "easeInOut", repeat: Infinity }}
        />

        <div className="relative mx-auto max-w-6xl px-5 pt-16 pb-14 sm:px-6 sm:pt-20">
          <motion.div variants={container} initial="hidden" animate="show" className="max-w-2xl">
            <motion.p
              variants={item}
              className="text-xs font-medium tracking-[0.12em] uppercase text-accent mb-4"
            >
              Contact
            </motion.p>
            <motion.h1
              variants={item}
              className="font-display text-balance text-4xl font-bold tracking-[-0.02em] text-fg sm:text-5xl"
            >
              Start the conversation
            </motion.h1>
            <motion.p variants={item} className="mt-4 max-w-lg text-base text-muted leading-relaxed">
              Discuss a new case or ask about the adjudication process. We
              typically respond within one working day.
            </motion.p>
          </motion.div>
        </div>
      </section>

      {/* ── Main grid ────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 pb-28 sm:px-6">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.5fr] lg:items-start">
          {/* Left — contact info */}
          <motion.div
            variants={container}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.2 }}
            className="space-y-9"
          >
            {/* Contact details */}
            <div className="space-y-1">
              {contactDetails.map((c) => {
                const Icon = c.icon;
                return (
                  <motion.div
                    key={c.label}
                    variants={item}
                    className="group flex items-start gap-4 rounded-xl px-2 py-2.5 -mx-2 transition-colors hover:bg-panel/60"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-subtle transition-transform duration-200 group-hover:scale-105">
                      <Icon className="h-4.5 w-4.5 text-accent" />
                    </div>
                    <div className="pt-1">
                      <p className="text-xs font-medium tracking-wide uppercase text-subtle">
                        {c.label}
                      </p>
                      {c.href ? (
                        <a
                          href={c.href}
                          className="mt-0.5 text-sm font-medium text-fg transition-colors hover:text-accent"
                        >
                          {c.value}
                        </a>
                      ) : (
                        <p className="mt-0.5 text-sm text-fg">{c.value}</p>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Response time indicator */}
            <motion.div
              variants={item}
              className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-accent-subtle to-transparent p-5"
            >
              <div className="mb-2 flex items-center gap-2.5">
                <Clock className="h-4 w-4 text-accent" />
                <p className="text-sm font-medium text-fg">Response time</p>
              </div>
              <p className="text-sm text-muted leading-relaxed">
                We respond to all new enquiries within one working day.
                Urgent matters can be discussed by phone.
              </p>
              <div className="mt-3 flex items-center gap-2">
                <span className="relative flex h-1.5 w-1.5">
                  <motion.span
                    className="absolute inline-flex h-full w-full rounded-full bg-emerald-500"
                    animate={reduce ? undefined : { scale: [1, 2.2], opacity: [0.6, 0] }}
                    transition={{ duration: 1.8, ease: "easeOut", repeat: Infinity }}
                  />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                </span>
                <span className="text-xs text-muted">Currently accepting new cases</span>
              </div>
            </motion.div>

            {/* What to tell us */}
            <motion.div variants={item}>
              <p className="text-xs font-medium tracking-[0.12em] uppercase text-subtle mb-3">
                What to include
              </p>
              <ul className="space-y-2.5 text-sm text-muted">
                {included.map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                    {line}
                  </li>
                ))}
              </ul>
            </motion.div>
          </motion.div>

          {/* Right — form */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="relative -mt-4 rounded-2xl border border-border/60 bg-surface p-8 shadow-xl shadow-fg/[0.03] lg:p-10"
          >
            <AnimatePresence mode="wait">
              {sent ? (
                <motion.div
                  key="sent"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center justify-center py-12 text-center"
                >
                  <motion.div
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 260, damping: 18 }}
                    className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-subtle"
                  >
                    <CheckCircle2 className="h-7 w-7 text-accent" />
                  </motion.div>
                  <h3 className="mt-5 text-lg font-semibold text-fg">
                    Message received
                  </h3>
                  <p className="mt-2 max-w-xs text-sm text-muted leading-relaxed">
                    We will reply within one working day. If your matter is
                    urgent, call us directly.
                  </p>
                </motion.div>
              ) : (
                <motion.form
                  key="form"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-5"
                  onSubmit={handleSubmit}
                >
                  {error && (
                    <div className="flex items-center gap-2 rounded-xl border border-danger/30 bg-danger/8 px-4 py-3 text-sm text-danger">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      {error}
                    </div>
                  )}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FocusField>
                      <Input id="name" name="name" label="Your name" placeholder="Thomas Whitfield" required />
                    </FocusField>
                    <FocusField>
                      <Input id="company" name="company" label="Company (optional)" placeholder="Whitfield Contractors Ltd" />
                    </FocusField>
                  </div>
                  <FocusField>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      label="Email address"
                      placeholder="t.whitfield@whitfieldcontracts.co.uk"
                      required
                    />
                  </FocusField>
                  <FocusField>
                    <Input
                      id="phone"
                      name="phone"
                      type="tel"
                      label="Phone (optional)"
                      placeholder="+44 (0)7700 900 847"
                    />
                  </FocusField>
                  <FocusField>
                    <Input
                      id="subject"
                      name="subject"
                      label="Subject"
                      placeholder="New adjudication — payment dispute"
                    />
                  </FocusField>
                  <FocusField>
                    <Textarea
                      id="message"
                      name="message"
                      label="Message"
                      rows={5}
                      placeholder="Briefly describe your dispute and any key dates…"
                      required
                    />
                  </FocusField>
                  <motion.div
                    onMouseMove={handleSpotlight}
                    className="relative overflow-hidden rounded-xl shadow-lg shadow-accent/10 transition-shadow duration-300 hover:shadow-xl hover:shadow-accent/25"
                    whileHover={reduce ? undefined : { scale: 1.01 }}
                    whileTap={reduce ? undefined : { scale: 0.98 }}
                  >
                    <Button type="submit" className="w-full" loading={sending}>
                      Send message
                    </Button>
                  </motion.div>
                </motion.form>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </section>
    </>
  );
}

function FocusField({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg transition-shadow duration-200 has-[:focus]:shadow-[0_0_0_4px_var(--color-accent-subtle)]">
      {children}
    </div>
  );
}
