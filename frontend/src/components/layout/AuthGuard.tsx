"use client";

import { useAuthStore } from "@/store/authStore";
import { getToken } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";

export function AuthGuard({
  children,
  requireStaff,
}: {
  children: React.ReactNode;
  requireStaff?: boolean;
}) {
  const router = useRouter();
  const { user, initialized, fetchUser } = useAuthStore();

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }
    if (!initialized) {
      fetchUser();
    }
  }, [initialized, fetchUser, router]);

  useEffect(() => {
    if (initialized && !user) {
      router.replace("/login");
    }
    if (initialized && user) {
      const staff = user.role === "super_admin" || user.role === "admin";
      if (requireStaff && !staff) router.replace("/portal");
      if (!requireStaff && staff) router.replace("/admin");
    }
  }, [initialized, user, requireStaff, router]);

  if (!initialized || !user) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted" />
      </div>
    );
  }

  return <>{children}</>;
}
