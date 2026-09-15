"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import type {
  AdjudicationCase,
  AdminDashboard,
  Company,
  PortalDashboard,
  User,
} from "@/types";

export function useAdminDashboard() {
  return useQuery({
    queryKey: ["admin", "dashboard"],
    queryFn: async () => (await api.get<AdminDashboard>("/admin/dashboard")).data,
  });
}

export function usePortalDashboard() {
  return useQuery({
    queryKey: ["portal", "dashboard"],
    queryFn: async () =>
      (await api.get<PortalDashboard>("/portal/dashboard")).data,
  });
}

export function useAdminCases(params?: Record<string, string>) {
  return useQuery({
    queryKey: ["admin", "cases", params],
    queryFn: async () =>
      (await api.get<{ data: AdjudicationCase[] }>("/admin/cases", { params }))
        .data.data,
  });
}

export function useAdminCase(id: string) {
  return useQuery({
    queryKey: ["admin", "case", id],
    queryFn: async () =>
      (await api.get<{ data: AdjudicationCase }>(`/admin/cases/${id}`)).data
        .data,
    enabled: !!id,
  });
}

export function useClients(search?: string) {
  return useQuery({
    queryKey: ["admin", "clients", search],
    queryFn: async () =>
      (
        await api.get<{ data: Company[] }>("/admin/clients", {
          params: search ? { search } : undefined,
        })
      ).data.data,
  });
}

export function useClient(id: string) {
  return useQuery({
    queryKey: ["admin", "client", id],
    queryFn: async () => (await api.get(`/admin/clients/${id}`)).data,
    enabled: !!id,
  });
}

export function useUsers() {
  return useQuery({
    queryKey: ["admin", "users"],
    queryFn: async () =>
      (await api.get<{ data: User[] }>("/admin/users")).data.data,
  });
}

export function usePortalCases() {
  return useQuery({
    queryKey: ["portal", "cases"],
    queryFn: async () =>
      (await api.get<{ data: AdjudicationCase[] }>("/portal/cases")).data.data,
  });
}

export function usePortalCase(id: string) {
  return useQuery({
    queryKey: ["portal", "case", id],
    queryFn: async () =>
      (await api.get<{ data: AdjudicationCase }>(`/portal/cases/${id}`)).data
        .data,
    enabled: !!id,
  });
}
