import type { UgcRecipeDraft } from '@/types/models';
import {
  MAX_ACTIVE_TIMER_SEC,
  MAX_WAIT_TIMER_SEC,
  MIN_ACTIVE_TIMER_SEC,
  MIN_WAIT_TIMER_SEC,
} from './timer';

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  firstErrorMessage: string | null;
}

export const MAX_INGREDIENTS = 20;
export const MAX_STEPS = 20;

/**
 * UGC 配方强制校验（SRS F-009 / D-005）：
 * 名称 1-30 字、分类必选、至少 1 项原料且每项标准用量(ml/g)必填，容器参考选填。
 */
export function validateUgcRecipe(draft: UgcRecipeDraft): ValidationResult {
  const errors: Record<string, string> = {};
  const title = draft.title.trim();

  if (title.length < 1 || title.length > 30) {
    errors.title = '配方名称需为 1–30 个字';
  }
  if (!draft.category || !draft.subCategory) {
    errors.category = '请选择配方分类与子类别';
  }
  if (draft.ingredients.length === 0) {
    errors.ingredients = '请至少添加 1 项原料';
  } else if (draft.ingredients.length > MAX_INGREDIENTS) {
    errors.ingredients = `原料最多支持 ${MAX_INGREDIENTS} 项`;
  } else {
    draft.ingredients.forEach((ing, idx) => {
      if (!ing.name.trim()) {
        errors[`ingredient_${idx}_name`] = `第 ${idx + 1} 项原料名称不能为空`;
      }
      const amt = Number(ing.standardAmount);
      if (!ing.standardAmount.trim() || Number.isNaN(amt) || amt <= 0) {
        errors[`ingredient_${idx}_amount`] = `第 ${idx + 1} 项原料请填写大于 0 的标准单位用量（ml/g）`;
      }
    });
  }

  if (draft.steps.length === 0) {
    errors.steps = '请至少添加 1 个制作步骤';
  } else if (draft.steps.length > MAX_STEPS) {
    errors.steps = `制作步骤最多支持 ${MAX_STEPS} 步`;
  } else {
    draft.steps.forEach((step, idx) => {
      if (!step.instruction.trim()) {
        errors[`step_${idx}_instruction`] = `第 ${idx + 1} 步操作说明不能为空`;
      }
      if (step.timerKind) {
        const totalSec = step.timerMinutes * 60 + step.timerSeconds;
        if (
          step.timerKind === 'active' &&
          (totalSec < MIN_ACTIVE_TIMER_SEC || totalSec > MAX_ACTIVE_TIMER_SEC)
        ) {
          errors[`step_${idx}_timer`] = `第 ${idx + 1} 步操作倒计时需在 10 秒–600 秒之间`;
        }
        if (
          step.timerKind === 'wait' &&
          (totalSec < MIN_WAIT_TIMER_SEC || totalSec > MAX_WAIT_TIMER_SEC)
        ) {
          errors[`step_${idx}_timer`] = `第 ${idx + 1} 步等待提醒需在 1 分钟–24 小时之间`;
        }
      }
    });
  }

  const keys = Object.keys(errors);
  return {
    valid: keys.length === 0,
    errors,
    firstErrorMessage: keys.length > 0 ? errors[keys[0]] : null,
  };
}
