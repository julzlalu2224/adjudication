import type { Metadata } from "next";
import { Reveal } from "@/components/ui/Reveal";
import { Button } from "@/components/ui/Button";
import Image from "next/image";
import Link from "next/link";
import { FileText, BookOpen, ScrollText, ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Resources",
  description:
    "Guides and reference material on UK construction adjudication. Plain-English explanations of the statutory process.",
};

const featured = {
  icon: BookOpen,
  title: "What is construction adjudication?",
  desc: "A complete plain-English guide to statutory adjudication under the Housing Grants, Construction and Regeneration Act 1996 — when to use it, how it works, and what to expect from the process.",
  tag: "Guide",
  readTime: "8 min read",
  image: "https://picsum.photos/seed/resources-featured/1200/600",
};

const articles = [
  {
    icon: ScrollText,
    title: "The Construction Act explained",
    desc: "How the Housing Grants, Construction and Regeneration Act 1996 underpins adjudication and what it means for your contract.",
    tag: "Legal",
    readTime: "6 min read",
    date: "12 Mar 2025",
  },
  {
    icon: FileText,
    title: "Preparing a strong referral",
    desc: "Practical guidance on evidence, chronologies and presenting a compelling referral that gives you the best chance of a favourable decision.",
    tag: "Practice",
    readTime: "7 min read",
    date: "4 Feb 2025",
  },
  {
    icon: ScrollText,
    title: "Smash and grab vs true value",
    desc: "Understanding the two routes to payment disputes — and which one applies to your situation.",
    tag: "Legal",
    readTime: "5 min read",
    date: "19 Jan 2025",
  },
  {
    icon: BookOpen,
    title: "Enforcing an adjudicator's decision",
    desc: "What happens when the other side won't pay, and how enforcement through the Technology and Construction Court works.",
    tag: "Guide",
    readTime: "6 min read",
    date: "11 Dec 2024",
  },
  {
    icon: FileText,
    title: "Adjudication timelines",
    desc: "The 28-day timetable, how extensions work, and how statutory deadlines are calculated under the Act.",
    tag: "Reference",
    readTime: "4 min read",
    date: "3 Nov 2024",
  },
];

const tagColors: Record<string, string> = {
  Guide: "text-accent bg-accent-subtle",
  Legal: "text-muted bg-panel",
  Practice: "text-muted bg-panel",
  Reference: "text-muted bg-panel",
};

export default function ResourcesPage() {
  return (
    <>
      {/* ── Header ───────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 pt-10 pb-12 sm:px-6">
        <Reveal y={16}>
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.12em] uppercase text-accent mb-4">
              Resources
            </p>
            <h1 className="font-display text-4xl font-bold tracking-[-0.02em] text-fg sm:text-5xl">
              Understand the process
            </h1>
            <p className="mt-4 text-base text-muted leading-relaxed">
              Guides and reference material on UK construction adjudication —
              written for contractors, not lawyers.
            </p>
          </div>
        </Reveal>
      </section>

      {/* ── Featured article ─────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 pb-6 sm:px-6">
        <Reveal y={14}>
          <article className="group overflow-hidden rounded-2xl border border-border bg-surface transition-all duration-300 hover:border-accent/25 hover:shadow-[0_4px_32px_rgba(29,78,137,0.08)] lg:grid lg:grid-cols-2">
            <div className="relative min-h-56 lg:min-h-[380px]">
              <Image
                src={featured.image}
                alt={featured.title}
                fill
                className="object-cover object-center"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            </div>
            <div className="flex flex-col justify-center p-8 lg:p-12">
              <div className="flex items-center gap-3 mb-5">
                <span
                  className={`text-xs font-medium px-2.5 py-1 rounded-md ${tagColors[featured.tag] ?? "text-muted bg-panel"}`}
                >
                  {featured.tag}
                </span>
                <span className="text-xs text-subtle">{featured.readTime}</span>
              </div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-fg sm:text-3xl">
                {featured.title}
              </h2>
              <p className="mt-3 text-sm text-muted leading-relaxed">
                {featured.desc}
              </p>
              <div className="mt-7">
                <Button variant="secondary" size="sm">
                  Read the guide <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </article>
        </Reveal>
      </section>

      {/* ── Articles grid ─────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 pt-6 pb-8 sm:px-6">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((a, i) => {
            const Icon = a.icon;
            return (
              <Reveal key={a.title} delay={i * 0.06} y={12}>
                <article className="group flex h-full flex-col rounded-2xl border border-border bg-surface p-7 transition-all duration-300 hover:border-accent/25 hover:shadow-[0_2px_16px_rgba(29,78,137,0.06)]">
                  <div className="flex items-center justify-between mb-5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-subtle">
                      <Icon className="h-5 w-5 text-accent" />
                    </div>
                    <span
                      className={`text-xs font-medium px-2.5 py-1 rounded-md ${tagColors[a.tag] ?? "text-muted bg-panel"}`}
                    >
                      {a.tag}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-fg leading-snug">
                    {a.title}
                  </h3>
                  <p className="mt-2.5 flex-1 text-sm text-muted leading-relaxed">
                    {a.desc}
                  </p>
                  <div className="mt-5 flex items-center justify-between text-xs text-subtle">
                    <span>{a.date}</span>
                    <span>{a.readTime}</span>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* ── More coming / CTA ────────────────────────────────────────── */}
      <section className="border-t border-border bg-surface">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6">
          <Reveal y={12}>
            <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:justify-between sm:text-left">
              <div>
                <p className="text-sm font-medium text-fg">
                  More guides are in progress
                </p>
                <p className="mt-1 text-sm text-muted">
                  Need advice on a specific dispute before then?
                </p>
              </div>
              <Link href="/contact" className="shrink-0">
                <Button>
                  Get in touch <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
