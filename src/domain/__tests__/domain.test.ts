import { describe, expect, it } from 'vitest';
import {
  formatIngredientAmount,
  hasAnyHouseholdMeasure,
} from '@/domain/measurement';
import {
  canUserViewRecipe,
  isRecoverable,
  isVisibleInShowcase,
  needsAlcoholAgeGate,
} from '@/domain/permission';
import {
  canStartActiveTimer,
  computeRemainingMs,
  formatCountdown,
  syncTimersWithNow,
} from '@/domain/timer';
import { validateUgcRecipe } from '@/domain/validator';
import type { BrewRecord, Recipe, TimerTask, UgcRecipeDraft } from '@/types/models';

describe('timer domain', () => {
  it('recomputes running timer accurately across background gaps', () => {
    const start = 1_000_000;
    const task: TimerTask = {
      id: 't1',
      recipeId: 'r1',
      stepId: 's1',
      stepOrder: 1,
      stepTitle: '静置',
      kind: 'active',
      initialDurationMs: 180_000,
      startedAt: start,
      targetEndAt: start + 180_000,
      pausedRemainingMs: null,
      status: 'running',
    };

    expect(computeRemainingMs(task, start + 60_000)).toBe(120_000);
    expect(formatCountdown(120_000, 'active')).toBe('02:00');

    const { updated, newlyCompleted } = syncTimersWithNow([task], start + 181_000);
    expect(updated[0].status).toBe('completed');
    expect(newlyCompleted).toHaveLength(1);
  });

  it('freezes paused timer without accumulating elapsed time', () => {
    const task: TimerTask = {
      id: 't2',
      recipeId: 'r1',
      stepId: 's2',
      stepOrder: 2,
      stepTitle: '萃取',
      kind: 'active',
      initialDurationMs: 30_000,
      startedAt: 1_000,
      targetEndAt: null,
      pausedRemainingMs: 18_000,
      status: 'paused',
    };
    expect(computeRemainingMs(task, 999_999)).toBe(18_000);
  });

  it('enforces max 2 concurrent active timers', () => {
    const mk = (id: string, kind: 'active' | 'wait'): TimerTask => ({
      id,
      recipeId: 'r1',
      stepId: id,
      stepOrder: 1,
      stepTitle: '步骤',
      kind,
      initialDurationMs: 60_000,
      startedAt: 1000,
      targetEndAt: 61_000,
      pausedRemainingMs: null,
      status: 'running',
    });

    expect(canStartActiveTimer([mk('1', 'active')])).toBe(true);
    expect(canStartActiveTimer([mk('1', 'active'), mk('2', 'active')])).toBe(false);
    expect(canStartActiveTimer([mk('1', 'active'), mk('2', 'wait')])).toBe(true);
  });
});

describe('measurement domain', () => {
  it('formats standard and household views with fallback for missing household measure', () => {
    const full = { standardAmount: 18, standardUnit: 'g' as const, householdMeasure: '约 3 勺' };
    const partial = { standardAmount: 10, standardUnit: 'ml' as const, householdMeasure: '' };

    expect(formatIngredientAmount(full, 'standard').text).toBe('18 g');
    expect(formatIngredientAmount(full, 'household').text).toBe('约 3 勺');
    expect(formatIngredientAmount(partial, 'household')).toEqual({
      text: '——',
      isApproximate: true,
      missingHousehold: true,
    });
    expect(hasAnyHouseholdMeasure([partial])).toBe(false);
    expect(hasAnyHouseholdMeasure([partial, full])).toBe(true);
  });
});

describe('permission domain', () => {
  const baseRecord: BrewRecord = {
    id: 'rec-1',
    userId: 'u-1',
    authorNickname: '豆仔',
    recipeId: 'r-1',
    recipeTitle: '拿铁',
    recipeCategory: 'coffee',
    measurementMode: 'standard',
    startedAt: 1000,
    finishedAt: 2000,
    moodText: '好喝',
    images: [],
    visibility: 'public',
    reviewStatus: 'approved',
    recordStatus: 'active',
    deletedAt: null,
    createdAt: 2000,
    updatedAt: 2000,
  };

  it('requires public + approved + active for showcase visibility', () => {
    expect(isVisibleInShowcase(baseRecord)).toBe(true);
    expect(isVisibleInShowcase({ ...baseRecord, visibility: 'private' })).toBe(false);
    expect(isVisibleInShowcase({ ...baseRecord, reviewStatus: 'pending' })).toBe(false);
    expect(isVisibleInShowcase({ ...baseRecord, recordStatus: 'deleted' })).toBe(false);
  });

  it('checks 24h recovery window and alcohol age gate', () => {
    const deleted: BrewRecord = {
      ...baseRecord,
      recordStatus: 'deleted',
      deletedAt: 1_000_000,
    };
    expect(isRecoverable(deleted, 1_000_000 + 3600_000)).toBe(true);
    expect(isRecoverable(deleted, 1_000_000 + 25 * 3600_000)).toBe(false);

    expect(needsAlcoholAgeGate({ category: 'alcohol' }, { isAdultConfirmed: false })).toBe(true);
    expect(needsAlcoholAgeGate({ category: 'coffee' }, { isAdultConfirmed: false })).toBe(false);
    expect(
      canUserViewRecipe(
        { visibility: 'private', reviewStatus: 'not_required', authorId: 'u-1' } as Recipe,
        'u-2'
      )
    ).toBe(false);
  });
});

describe('ugc validator', () => {
  it('blocks recipe missing standard amount even if household measure is provided', () => {
    const draft: UgcRecipeDraft = {
      title: '柠檬冷萃',
      category: 'coffee',
      subCategory: 'americano',
      ingredients: [
        { name: '咖啡豆', standardAmount: '', standardUnit: 'g', householdMeasure: '3勺' },
      ],
      tools: [],
      steps: [{ shortTitle: '浸泡', instruction: '冷藏一夜', timerMinutes: 0, timerSeconds: 0 }],
      visibility: 'public',
    };
    const res = validateUgcRecipe(draft);
    expect(res.valid).toBe(false);
    expect(res.errors.ingredient_0_amount).toContain('标准单位用量');
  });
});
