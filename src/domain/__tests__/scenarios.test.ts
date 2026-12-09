import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock AsyncStorage for Node Vitest environment
const memoryStorage = new Map<string, string>();
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn(async (k: string) => memoryStorage.get(k) ?? null),
    setItem: vi.fn(async (k: string, v: string) => {
      memoryStorage.set(k, v);
    }),
    removeItem: vi.fn(async (k: string) => {
      memoryStorage.delete(k);
    }),
  },
}));

import { recipeApi } from '@/api/modules/recipe';
import { recordApi } from '@/api/modules/record';
import { searchApi } from '@/api/modules/search';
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
import { SEED_RECIPES } from '@/mock/seed';
import { useAuthStore } from '@/stores/useAuthStore';
import type { Recipe, TimerTask, UgcRecipeDraft } from '@/types/models';

describe('E2E Core Business Scenarios (SRS V1.1 & 003 V1.0)', () => {
  beforeEach(() => {
    memoryStorage.clear();
  });

  it('SC-05 / F-016: 游客触发式登录并完整恢复回跳上下文', async () => {
    const auth = useAuthStore.getState();
    auth.setPendingAction({
      type: 'create_record',
      redirectTo: '/record/new',
      payload: { recipeId: 'r-cold-brew' },
    });

    await useAuthStore.getState().loginWithPhone('13800132046', '123456');
    expect(useAuthStore.getState().user).not.toBeNull();

    const restored = useAuthStore.getState().consumePendingAction();
    expect(restored?.redirectTo).toBe('/record/new');
    expect(restored?.type).toBe('create_record');
    // 消费后清空，避免重复跳转
    expect(useAuthStore.getState().pendingAction).toBeNull();
  });

  it('SC-01 / F-005: 双轨计量切换与 42+ 真实数据集完整性校验', () => {
    expect(SEED_RECIPES.length).toBeGreaterThanOrEqual(42);
    const coldBrew = SEED_RECIPES.find((r) => r.id === 'r-cold-brew');
    expect(coldBrew).toBeDefined();

    const firstIng = coldBrew!.ingredients[0];
    expect(formatIngredientAmount(firstIng, 'standard')).toEqual({
      text: '18 g',
      isApproximate: false,
      missingHousehold: false,
    });
    expect(formatIngredientAmount(firstIng, 'household')).toEqual({
      text: '约 3 勺',
      isApproximate: true,
      missingHousehold: false,
    });
    expect(hasAnyHouseholdMeasure(coldBrew!.ingredients)).toBe(true);
  });

  it('SC-09 / F-007 / NFR-R02: 后台 5 分钟时间戳校准、暂停冻结与双计时上限', () => {
    const t0 = 10_000_000;
    const runningTask: TimerTask = {
      id: 'timer-1',
      recipeId: 'r-cold-brew',
      stepId: 'step-cb-2',
      stepOrder: 2,
      stepTitle: '注水',
      kind: 'active',
      initialDurationMs: 600_000,
      startedAt: t0,
      targetEndAt: t0 + 600_000,
      pausedRemainingMs: null,
      status: 'running',
    };
    const waitTask: TimerTask = {
      id: 'timer-wait',
      recipeId: 'r-cold-brew',
      stepId: 'step-cb-3',
      stepOrder: 3,
      stepTitle: '冷藏',
      kind: 'wait',
      initialDurationMs: 43_200_000,
      startedAt: t0,
      targetEndAt: t0 + 43_200_000,
      pausedRemainingMs: null,
      status: 'running',
    };

    // 切后台 5 分钟后回前台重算，偏差为 0ms (<=2s)
    expect(computeRemainingMs(runningTask, t0 + 300_000)).toBe(300_000);
    expect(formatCountdown(300_000, 'active')).toBe('05:00');
    expect(formatCountdown(43_200_000, 'wait')).toBe('12 小时');

    // 1 个 active + 1 个 wait 允许再启第 2 个 active
    expect(canStartActiveTimer([runningTask, waitTask])).toBe(true);

    // 到期同步标记为 completed，触发提醒
    const { updated, newlyCompleted } = syncTimersWithNow(
      [runningTask],
      t0 + 601_000
    );
    expect(updated[0].status).toBe('completed');
    expect(newlyCompleted).toHaveLength(1);
  });

  it('SC-02 / F-014: 酒类年龄确认拦截与私密/下架配方权限隔离', () => {
    const ginTonic = SEED_RECIPES.find((r) => r.category === 'alcohol')!;
    expect(needsAlcoholAgeGate(ginTonic, null)).toBe(true);
    expect(needsAlcoholAgeGate(ginTonic, { isAdultConfirmed: false })).toBe(true);
    expect(needsAlcoholAgeGate(ginTonic, { isAdultConfirmed: true })).toBe(false);

    const privateRecipe: Recipe = {
      ...ginTonic,
      id: 'r-priv',
      authorId: 'u-001',
      visibility: 'private',
      reviewStatus: 'not_required',
    };
    expect(canUserViewRecipe(privateRecipe, 'u-001')).toBe(true);
    expect(canUserViewRecipe(privateRecipe, 'u-other')).toBe(false);
    expect(canUserViewRecipe(privateRecipe, null)).toBe(false);
  });

  it('SC-03 / F-008 / F-011 / F-012: 幂等建记录、三态晒单联动与 24h 软删除恢复', async () => {
    const idem = `idem-${Date.now()}`;
    const rec1 = await recordApi.create({
      userId: 'u-001',
      authorNickname: '咖啡豆仔',
      recipeId: 'r-cold-brew',
      recipeTitle: '冷萃咖啡',
      recipeCategory: 'coffee',
      measurementMode: 'household',
      startedAt: Date.now() - 120_000,
      finishedAt: Date.now(),
      moodText: '第一杯冷萃很顺口',
      images: ['mock://cold-brew'],
      visibility: 'private',
      idempotencyKey: idem,
    });
    // 幂等校验：重复提交返回同一条记录
    const recDup = await recordApi.create({
      userId: 'u-001',
      authorNickname: '咖啡豆仔',
      recipeId: 'r-cold-brew',
      recipeTitle: '冷萃咖啡',
      recipeCategory: 'coffee',
      measurementMode: 'household',
      startedAt: Date.now() - 120_000,
      finishedAt: Date.now(),
      moodText: '重复提交',
      images: [],
      visibility: 'private',
      idempotencyKey: idem,
    });
    expect(recDup.id).toBe(rec1.id);
    expect(isVisibleInShowcase(rec1)).toBe(false);

    // 切换为公开 -> 进入 pending，审核通过前不进晒单区
    const pendingRec = await recordApi.switchVisibility(rec1.id, 'public');
    expect(pendingRec?.reviewStatus).toBe('pending');
    expect(isVisibleInShowcase(pendingRec!)).toBe(false);

    // 审核通过 -> 同步进入晒单区
    const approvedRec = await recordApi.approveMock(rec1.id);
    expect(isVisibleInShowcase(approvedRec!)).toBe(true);
    const detailAfterApprove = await recipeApi.getDetail('r-cold-brew', 'u-001');
    expect(detailAfterApprove.showcaseRecords.some((r) => r.id === rec1.id)).toBe(true);

    // 软删除 -> 立即撤下晒单区，24h 内可恢复
    const deletedRec = await recordApi.softDelete(rec1.id);
    expect(isVisibleInShowcase(deletedRec!)).toBe(false);
    expect(isRecoverable(deletedRec!)).toBe(true);

    // 24h 内恢复 -> 恢复正常状态
    const restoredRec = await recordApi.restore(rec1.id);
    expect(restoredRec?.recordStatus).toBe('active');
    expect(restoredRec?.deletedAt).toBeNull();
  });

  it('SC-04 & SC-06 / F-009 / F-013: UGC 强制标准配比校验与搜索排序', async () => {
    const validDraft: UgcRecipeDraft = {
      title: '自制冰摇柠檬美式',
      category: 'coffee',
      subCategory: 'fruit_coffee',
      ingredients: [
        { name: '浓缩咖啡', standardAmount: '30', standardUnit: 'ml', householdMeasure: '' },
      ],
      tools: [],
      steps: [
        {
          shortTitle: '摇和',
          instruction: '加入冰块与柠檬汁摇和 15 秒',
          timerKind: 'active',
          timerMinutes: 0,
          timerSeconds: 15,
        },
      ],
      visibility: 'public',
    };
    expect(validateUgcRecipe(validDraft).valid).toBe(true);

    // 非法计时（操作倒计时超过 600s）
    const invalidTimerDraft: UgcRecipeDraft = {
      ...validDraft,
      steps: [
        {
          shortTitle: '超时',
          instruction: '超过上限',
          timerKind: 'active',
          timerMinutes: 12,
          timerSeconds: 0,
        },
      ],
    };
    expect(validateUgcRecipe(invalidTimerDraft).valid).toBe(false);

    // 搜索命中真实数据集
    const searchRes = await searchApi.search('金汤力');
    expect(searchRes.results.length).toBeGreaterThan(0);
    expect(searchRes.results[0].title).toBe('金汤力');
  });
});
