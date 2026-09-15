"use client";

import { AppShell, type NavItem } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/layout/AuthGuard";
import { LayoutDashboard, Briefcase, FileText, Bell, Settings } from "lucide-react";

const nav: NavItem[] = [
  { href: "/portal", label: "Dashboard", icon: LayoutDashboard },
  { href: "/portal/cases", label: "My Cases", icon: Briefcase },
  { href: "/portal/documents", label: "Documents", icon: FileText },
  { href: "/portal/notifications", label: "Notifications", icon: Bell },
  { href: "/portal/settings", label: "Settings", icon: Settings },
];

export default function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard>
      <AppShell nav={nav}>{children}</AppShell>
    </AuthGuard>
  );
}
