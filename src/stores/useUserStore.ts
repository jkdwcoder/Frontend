import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { recipeApi } from '@/api/modules/recipe';
import { userApi } from '@/api/modules/user';
import type { UserProfile } from '@/types/models';
import { useAuthStore } from './useAuthStore';

const ONBOARDING_KEY = 'yinshi_onboarding_done_v1';

interface UserState {
  profile: UserProfile | null;
  favoriteIds: string[];
  hasCompletedOnboarding: boolean;

  setProfileDirect: (profile: UserProfile) => void;
  loadProfile: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>, nickname?: string) => Promise<void>;
  confirmAdult: () => Promise<void>;
  markOnboardingDone: () => Promise<void>;
  checkOnboardingDone: () => Promise<boolean>;
  toggleFavorite: (recipeId: string) => Promise<boolean>;
}

export const useUserStore = create<UserState>((set, get) => ({
  profile: null,
  favoriteIds: [],
  hasCompletedOnboarding: false,

  setProfileDirect: (profile) =>
    set({
      profile,
      hasCompletedOnboarding: profile.hasCompletedOnboarding,
    }),

  loadProfile: async () => {
    try {
      const [{ user, profile }, favIds] = await Promise.all([
        userApi.getProfile(),
        recipeApi.getFavoriteIds(),
      ]);
      set({
        profile,
        favoriteIds: favIds,
        hasCompletedOnboarding: profile.hasCompletedOnboarding,
      });
      if (useAuthStore.getState().user) {
        await useAuthStore.getState().syncUser(user);
      }
    } catch {
      // 游客或离线时保持当前状态
    }
  },

  updateProfile: async (patch, nickname) => {
    const { user, profile } = await userApi.updateProfile(patch, nickname);
    set({
      profile,
      hasCompletedOnboarding: profile.hasCompletedOnboarding,
    });
    if (useAuthStore.getState().user) {
      await useAuthStore.getState().syncUser(user);
    }
  },

  confirmAdult: async () => {
    const current = get().profile;
    if (current) {
      await get().updateProfile({ isAdultConfirmed: true });
    } else {
      set({
        profile: {
          userId: 'guest',
          ageRange: '18+',
          isAdultConfirmed: true,
          flavorPreferences: [],
          categoryPreferences: ['coffee', 'alcohol'],
          gearList: [],
          defaultMeasurement: 'household',
          hasCompletedOnboarding: true,
        },
      });
    }
  },

  markOnboardingDone: async () => {
    set({ hasCompletedOnboarding: true });
    try {
      await AsyncStorage.setItem(ONBOARDING_KEY, '1');
    } catch {
      // 忽略存储异常
    }
  },

  checkOnboardingDone: async () => {
    if (get().hasCompletedOnboarding) return true;
    try {
      const val = await AsyncStorage.getItem(ONBOARDING_KEY);
      const done = val === '1';
      set({ hasCompletedOnboarding: done });
      return done;
    } catch {
      return false;
    }
  },

  toggleFavorite: async (recipeId) => {
    const added = await recipeApi.toggleFavorite(recipeId);
    const current = get().favoriteIds;
    set({
      favoriteIds: added
        ? [recipeId, ...current.filter((id) => id !== recipeId)]
        : current.filter((id) => id !== recipeId),
    });
    return added;
  },
}));
