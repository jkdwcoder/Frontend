import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { setApiAuthToken } from '@/api/client';
import { authApi } from '@/api/modules/auth';
import type { PendingAuthAction, UserAccount } from '@/types/models';
import { useUserStore } from './useUserStore';

const AUTH_STORAGE_KEY = 'yinshi_auth_session_v1';

interface AuthState {
  user: UserAccount | null;
  token: string | null;
  isHydrated: boolean;
  pendingAction: PendingAuthAction | null;

  hydrate: () => Promise<void>;
  setPendingAction: (action: PendingAuthAction | null) => void;
  consumePendingAction: () => PendingAuthAction | null;
  loginWithPhone: (phone: string, code: string) => Promise<void>;
  logout: () => Promise<void>;
  requestDeletion: () => Promise<void>;
  syncUser: (user: UserAccount) => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isHydrated: false,
  pendingAction: null,

  hydrate: async () => {
    if (get().isHydrated) return;
    try {
      const raw = await AsyncStorage.getItem(AUTH_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { user: UserAccount; token: string };
        setApiAuthToken(parsed.token);
        set({ user: parsed.user, token: parsed.token, isHydrated: true });
        await useUserStore.getState().loadProfile();
        return;
      }
    } catch {
      // 忽略恢复失败，默认游客态
    }
    set({ isHydrated: true });
  },

  setPendingAction: (action) => set({ pendingAction: action }),

  consumePendingAction: () => {
    const current = get().pendingAction;
    set({ pendingAction: null });
    return current;
  },

  loginWithPhone: async (phone, code) => {
    const result = await authApi.loginWithPhone(phone, code);
    set({ user: result.user, token: result.token });
    useUserStore.getState().setProfileDirect(result.profile);
    try {
      await AsyncStorage.setItem(
        AUTH_STORAGE_KEY,
        JSON.stringify({ user: result.user, token: result.token })
      );
    } catch {
      // 忽略本地存储异常
    }
  },

  logout: async () => {
    await authApi.logout();
    set({ user: null, token: null, pendingAction: null });
    try {
      await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // 忽略清理异常
    }
  },

  requestDeletion: async () => {
    const updated = await authApi.requestAccountDeletion();
    set({ user: updated });
    try {
      await AsyncStorage.setItem(
        AUTH_STORAGE_KEY,
        JSON.stringify({ user: updated, token: get().token })
      );
    } catch {
      // 忽略存储异常
    }
  },

  syncUser: async (user) => {
    set({ user });
    const token = get().token;
    if (token) {
      try {
        await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ user, token }));
      } catch {
        // 忽略存储异常
      }
    }
  },
}));
