import { create } from "zustand";

import { tokenMemory } from "@/shared/utils/token";

import type { IAuthState, IAuthUser } from "../types/auth.types";

export const useAuthStore = create<IAuthState>()((set) => ({
  accessToken: null,
  user: null,
  isAuthenticated: false,
  isInitialized: false,

  setInitialized: (value: boolean) => {
    set({ isInitialized: value });
  },

  setAccessToken: (token) => {
    if (token) {
      tokenMemory.set(token);
    } else {
      tokenMemory.clear();
    }

    set({
      accessToken: token,
      isAuthenticated: !!token,
    });
  },

  setUser: (user: IAuthUser | null) => {
    set({ user });
  },

  logout: () => {
    tokenMemory.clear();

    set({
      accessToken: null,
      user: null,
      isAuthenticated: false,
      isInitialized: true,
    });
  },
}));
