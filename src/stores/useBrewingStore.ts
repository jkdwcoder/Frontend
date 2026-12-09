import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import {
  canStartActiveTimer,
  computeRemainingMs,
  syncTimersWithNow,
} from '@/domain/timer';
import type {
  BrewProgressSnapshot,
  MeasurementMode,
  Recipe,
  RecipeStep,
  TimerTask,
} from '@/types/models';

const BREW_STORAGE_KEY = 'yinshi_brew_session_v1';

interface PersistedBrewState {
  recipeSnapshot: Recipe | null;
  progress: BrewProgressSnapshot | null;
  timers: TimerTask[];
}

interface BrewingState extends PersistedBrewState {
  expiredNotice: TimerTask | null;
  lastError: string | null;

  hydrate: () => Promise<void>;
  startBrewing: (recipe: Recipe, mode: MeasurementMode) => Promise<void>;
  resumeOrKeepProgress: (recipe: Recipe, mode: MeasurementMode) => Promise<void>;
  goToStep: (stepIndex: number) => Promise<void>;
  setMeasurementMode: (mode: MeasurementMode) => Promise<void>;
  startOrResumeStepTimer: (step: RecipeStep) => Promise<{ ok: boolean; error?: string }>;
  pauseTimer: (timerId: string) => Promise<void>;
  resetTimer: (timerId: string) => Promise<void>;
  dismissExpiredNotice: () => void;
  recalculateTimers: () => void;
  clearBrewing: () => Promise<void>;
}

async function savePersisted(data: PersistedBrewState): Promise<void> {
  try {
    await AsyncStorage.setItem(BREW_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // 忽略本地存储异常
  }
}

export const useBrewingStore = create<BrewingState>((set, get) => ({
  recipeSnapshot: null,
  progress: null,
  timers: [],
  expiredNotice: null,
  lastError: null,

  hydrate: async () => {
    try {
      const raw = await AsyncStorage.getItem(BREW_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as PersistedBrewState;
      const { updated, newlyCompleted } = syncTimersWithNow(parsed.timers ?? []);
      set({
        recipeSnapshot: parsed.recipeSnapshot ?? null,
        progress: parsed.progress ?? null,
        timers: updated,
        expiredNotice: newlyCompleted[0] ?? null,
      });
    } catch {
      // 忽略读取异常
    }
  },

  startBrewing: async (recipe, mode) => {
    const now = Date.now();
    const snapshot: Recipe = JSON.parse(JSON.stringify(recipe)) as Recipe;
    const progress: BrewProgressSnapshot = {
      recipeId: recipe.id,
      recipeTitle: recipe.title,
      currentStepIndex: 0,
      measurementMode: mode,
      startedAt: now,
      updatedAt: now,
    };
    const next: PersistedBrewState = {
      recipeSnapshot: snapshot,
      progress,
      timers: [],
    };
    set({ ...next, expiredNotice: null, lastError: null });
    await savePersisted(next);
  },

  resumeOrKeepProgress: async (recipe, mode) => {
    const current = get().progress;
    if (current && current.recipeId === recipe.id) {
      const updatedProgress = { ...current, measurementMode: mode, updatedAt: Date.now() };
      set({ progress: updatedProgress });
      await savePersisted({
        recipeSnapshot: get().recipeSnapshot ?? recipe,
        progress: updatedProgress,
        timers: get().timers,
      });
      return;
    }
    await get().startBrewing(recipe, mode);
  },

  goToStep: async (stepIndex) => {
    const { progress, recipeSnapshot, timers } = get();
    if (!progress || !recipeSnapshot) return;
    const clamped = Math.max(0, Math.min(stepIndex, recipeSnapshot.steps.length - 1));
    const nextProgress: BrewProgressSnapshot = {
      ...progress,
      currentStepIndex: clamped,
      updatedAt: Date.now(),
    };
    set({ progress: nextProgress });
    await savePersisted({ recipeSnapshot, progress: nextProgress, timers });
  },

  setMeasurementMode: async (mode) => {
    const { progress, recipeSnapshot, timers } = get();
    if (!progress || !recipeSnapshot) return;
    const nextProgress: BrewProgressSnapshot = {
      ...progress,
      measurementMode: mode,
      updatedAt: Date.now(),
    };
    set({ progress: nextProgress });
    await savePersisted({ recipeSnapshot, progress: nextProgress, timers });
  },

  startOrResumeStepTimer: async (step) => {
    const { recipeSnapshot, progress, timers } = get();
    if (!recipeSnapshot || !progress || !step.timerSeconds || !step.timerKind) {
      return { ok: false, error: '当前步骤没有配置计时器' };
    }

    const existing = timers.find((t) => t.stepId === step.id);
    const now = Date.now();

    if (existing && existing.status === 'running') {
      return { ok: true };
    }

    if (step.timerKind === 'active' && !canStartActiveTimer(timers)) {
      const msg = '最多同时运行 2 个计时';
      set({ lastError: msg });
      return { ok: false, error: msg };
    }

    let nextTimers: TimerTask[];
    if (existing) {
      const remMs =
        existing.status === 'paused' && existing.pausedRemainingMs !== null
          ? existing.pausedRemainingMs
          : existing.initialDurationMs;
      nextTimers = timers.map((t) =>
        t.id === existing.id
          ? {
              ...t,
              status: 'running',
              startedAt: now,
              targetEndAt: now + remMs,
              pausedRemainingMs: null,
            }
          : t
      );
    } else {
      const durationMs = step.timerSeconds * 1000;
      const newTask: TimerTask = {
        id: `timer-${step.id}-${now}`,
        recipeId: recipeSnapshot.id,
        stepId: step.id,
        stepOrder: step.order,
        stepTitle: step.shortTitle,
        kind: step.timerKind,
        initialDurationMs: durationMs,
        startedAt: now,
        targetEndAt: now + durationMs,
        pausedRemainingMs: null,
        status: 'running',
      };
      nextTimers = [...timers, newTask];
    }

    set({ timers: nextTimers, lastError: null });
    await savePersisted({ recipeSnapshot, progress, timers: nextTimers });
    return { ok: true };
  },

  pauseTimer: async (timerId) => {
    const { recipeSnapshot, progress, timers } = get();
    const now = Date.now();
    const nextTimers = timers.map((t) => {
      if (t.id !== timerId || t.status !== 'running') return t;
      return {
        ...t,
        status: 'paused' as const,
        pausedRemainingMs: computeRemainingMs(t, now),
        targetEndAt: null,
      };
    });
    set({ timers: nextTimers });
    await savePersisted({ recipeSnapshot, progress, timers: nextTimers });
  },

  resetTimer: async (timerId) => {
    const { recipeSnapshot, progress, timers } = get();
    const nextTimers = timers.map((t) =>
      t.id === timerId
        ? {
            ...t,
            status: 'idle' as const,
            startedAt: null,
            targetEndAt: null,
            pausedRemainingMs: t.initialDurationMs,
          }
        : t
    );
    set({ timers: nextTimers });
    await savePersisted({ recipeSnapshot, progress, timers: nextTimers });
  },

  dismissExpiredNotice: () => set({ expiredNotice: null }),

  recalculateTimers: () => {
    const { timers, recipeSnapshot, progress } = get();
    if (timers.length === 0) return;
    const { updated, newlyCompleted } = syncTimersWithNow(timers);
    if (newlyCompleted.length > 0) {
      set({ timers: updated, expiredNotice: newlyCompleted[0] });
      void savePersisted({ recipeSnapshot, progress, timers: updated });
    }
  },

  clearBrewing: async () => {
    set({
      recipeSnapshot: null,
      progress: null,
      timers: [],
      expiredNotice: null,
      lastError: null,
    });
    try {
      await AsyncStorage.removeItem(BREW_STORAGE_KEY);
    } catch {
      // 忽略清理异常
    }
  },
}));
