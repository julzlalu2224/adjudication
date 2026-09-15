"use client";

import { Logo } from "@/components/layout/Logo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";

const links = [
  { href: "/services", label: "Services" },
  { href: "/about", label: "About" },
  { href: "/pricing", label: "Pricing" },
  { href: "/resources", label: "Resources" },
  { href: "/contact", label: "Contact" },
];

export function PublicNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    // Threshold of 1 — anything past the very top becomes solid
    const check = () => setScrolled(window.scrollY > 1);
    check(); // sync immediately after mount
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, []);

  // Note: the mobile drawer links each call setOpen(false) on click, so the
  // menu closes on navigation without needing a pathname effect.

  return (
    <header
      className={cn(
        "fixed top-0 z-40 w-full transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
        scrolled
          ? "bg-surface/[0.97] backdrop-blur-xl shadow-[0_1px_0_0_var(--color-border)]"
          : "bg-transparent"
      )}
    >
      <div className="grid h-[68px] w-full grid-cols-[1fr_auto_1fr] items-center px-6 sm:px-10">

        {/* Logo */}
        <Link href="/" className="flex-shrink-0 flex items-center justify-self-start">
          <Logo />
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-0.5 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "relative px-3.5 py-2 text-sm font-medium transition-colors duration-200",
                pathname === l.href
                  ? "text-fg"
                  : "text-muted hover:text-fg"
              )}
            >
              {l.label}
              {pathname === l.href && (
                <span className="absolute inset-x-3.5 bottom-0 h-px rounded-full bg-accent" />
              )}
            </Link>
          ))}
        </nav>

        {/* Right side */}
        <div className="flex items-center justify-self-end gap-2">
          <ThemeToggle />

          <div className="hidden items-center gap-1.5 sm:flex">
            <Link href="/login">
              <Button variant="ghost" size="sm">
                Log in
              </Button>
            </Link>
            <Link href="/login">
              <Button
                size="sm"
                className="bg-accent text-accent-fg hover:opacity-90 active:scale-[0.97]"
              >
                Start a case
              </Button>
            </Link>
          </div>

          {/* Mobile hamburger */}
          <button
            className="flex h-9 w-9 items-center justify-center rounded-xl text-muted transition-colors hover:bg-panel hover:text-fg md:hidden cursor-pointer"
            onClick={() => setOpen(!open)}
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="shadow-[0_1px_0_0_var(--color-border)] bg-surface/[0.97] backdrop-blur-xl md:hidden">
          <nav className="mx-auto max-w-6xl flex flex-col gap-0.5 px-3 py-3">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors",
                  pathname === l.href
                    ? "bg-panel text-fg"
                    : "text-muted hover:bg-panel hover:text-fg"
                )}
              >
                {pathname === l.href && (
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                )}
                {l.label}
              </Link>
            ))}

            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-border pt-3">
              <Link href="/login" onClick={() => setOpen(false)}>
                <Button variant="secondary" className="w-full">
                  Log in
                </Button>
              </Link>
              <Link href="/login" onClick={() => setOpen(false)}>
                <Button className="w-full bg-accent text-accent-fg hover:opacity-90">
                  Start a case
                </Button>
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
