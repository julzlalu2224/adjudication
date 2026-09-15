"use client";

import { AppShell, type NavItem } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/layout/AuthGuard";
import {
  LayoutDashboard,
  Building2,
  Briefcase,
  FileText,
  Users,
  Bell,
  Settings,
  BarChart3,
  History,
} from "lucide-react";

const nav: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/clients", label: "Clients", icon: Building2 },
  { href: "/admin/cases", label: "Cases", icon: Briefcase },
  { href: "/admin/documents", label: "Documents", icon: FileText },
  { href: "/admin/reports", label: "Reports", icon: BarChart3 },
  { href: "/admin/activity", label: "Activity", icon: History },
  { href: "/admin/notifications", label: "Notifications", icon: Bell },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard requireStaff>
      <AppShell nav={nav}>{children}</AppShell>
    </AuthGuard>
  );
}
