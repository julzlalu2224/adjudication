import { Logo } from "@/components/layout/Logo";
import Link from "next/link";

export function PublicFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[2fr_1fr_1fr_1fr]">
          {/* Brand */}
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-sm text-muted leading-relaxed">
              Specialist UK construction adjudication. We manage disputes from
              notice to enforcement — quickly, fairly, and transparently.
            </p>
            <p className="mt-4 text-xs text-subtle">
              Regulated under the Housing Grants, Construction and Regeneration
              Act 1996.
            </p>
          </div>

          {/* Platform */}
          <div>
            <p className="text-xs font-medium tracking-[0.12em] uppercase text-subtle mb-4">
              Platform
            </p>
            <ul className="space-y-2.5 text-sm">
              {[
                { href: "/services", label: "Services" },
                { href: "/pricing", label: "Pricing" },
                { href: "/resources", label: "Resources" },
                { href: "/login", label: "Client portal" },
              ].map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="text-muted hover:text-fg transition-colors"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <p className="text-xs font-medium tracking-[0.12em] uppercase text-subtle mb-4">
              Company
            </p>
            <ul className="space-y-2.5 text-sm">
              {[
                { href: "/about", label: "About" },
                { href: "/contact", label: "Contact" },
              ].map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="text-muted hover:text-fg transition-colors"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal */}
          <div>
            <p className="text-xs font-medium tracking-[0.12em] uppercase text-subtle mb-4">
              Legal
            </p>
            <ul className="space-y-2.5 text-sm">
              {[
                { href: "/privacy", label: "Privacy policy" },
                { href: "/terms", label: "Terms of service" },
              ].map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="text-muted hover:text-fg transition-colors"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-border pt-6 text-xs text-subtle sm:flex-row">
          <p>© {new Date().getFullYear()} Adjudication Services Ltd. All rights reserved.</p>
          <p>Registered in England and Wales</p>
        </div>
      </div>
    </footer>
  );
}
