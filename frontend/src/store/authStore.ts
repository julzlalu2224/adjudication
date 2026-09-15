import { create } from "zustand";
import { api, setToken } from "@/lib/api";
import type { User } from "@/types";

interface AuthState {
  user: User | null;
  loading: boolean;
  initialized: boolean;
  login: (email: string, password: string) => Promise<{ redirect: string }>;
  logout: () => Promise<void>;
  fetchUser: () => Promise<void>;
  isStaff: () => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  loading: false,
  initialized: false,

  login: async (email, password) => {
    set({ loading: true });
    try {
      const { data } = await api.post("/auth/login", {
        email,
        password,
        device_name: "web",
      });
      setToken(data.token);
      set({ user: data.user });
      return { redirect: data.redirect as string };
    } finally {
      set({ loading: false });
    }
  },

  logout: async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      /* ignore */
    }
    setToken(null);
    set({ user: null });
  },

  fetchUser: async () => {
    try {
      const { data } = await api.get("/auth/me");
      set({ user: data.user, initialized: true });
    } catch {
      set({ user: null, initialized: true });
    }
  },

  isStaff: () => {
    const role = get().user?.role;
    return role === "super_admin" || role === "admin";
  },
}));
