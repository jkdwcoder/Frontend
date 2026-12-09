import type { BrewRecord, Recipe, UserProfile } from '@/types/models';

export const RECOVERY_WINDOW_MS = 24 * 60 * 60 * 1000;

/**
 * 晒单区与公共记录可见性判定：
 * 仅当 visibility=public、reviewStatus=approved 且 recordStatus=active 时可被他人查看。
 */
export function isVisibleInShowcase(record: BrewRecord): boolean {
  return (
    record.visibility === 'public' &&
    record.reviewStatus === 'approved' &&
    record.recordStatus === 'active'
  );
}

/**
 * 配方可见性判定：公开且审核通过，或作者本人创建的正常配方。
 */
export function canUserViewRecipe(
  recipe: Recipe,
  currentUserId: string | null
): boolean {
  if (recipe.reviewStatus === 'removed') {
    return Boolean(currentUserId && recipe.authorId === currentUserId);
  }
  if (recipe.visibility === 'public' && recipe.reviewStatus === 'approved') {
    return true;
  }
  return Boolean(currentUserId && recipe.authorId === currentUserId);
}

/** 判断已删除记录是否仍在 24 小时可恢复窗口内 */
export function isRecoverable(
  record: BrewRecord,
  now: number = Date.now()
): boolean {
  if (record.recordStatus !== 'deleted' || !record.deletedAt) return false;
  return now - record.deletedAt <= RECOVERY_WINDOW_MS;
}

/** 判断访问酒类配方前是否需要触发年龄确认拦截 */
export function needsAlcoholAgeGate(
  recipe: Pick<Recipe, 'category'>,
  profile: Pick<UserProfile, 'isAdultConfirmed'> | null
): boolean {
  if (recipe.category !== 'alcohol') return false;
  return !profile?.isAdultConfirmed;
}
