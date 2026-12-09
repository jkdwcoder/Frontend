import type { IngredientItem, MeasurementMode } from '@/types/models';

export interface FormattedIngredientAmount {
  text: string;
  isApproximate: boolean;
  missingHousehold: boolean;
}

/**
 * 双轨计量格式化：标准单位(ml/g)为唯一基准，容器参考为手工填写的近似表达。
 * 若容器参考缺失，在容器视图中展示“——”并标记 missingHousehold。
 */
export function formatIngredientAmount(
  ingredient: Pick<IngredientItem, 'standardAmount' | 'standardUnit' | 'householdMeasure'>,
  mode: MeasurementMode
): FormattedIngredientAmount {
  if (mode === 'standard') {
    return {
      text: `${ingredient.standardAmount} ${ingredient.standardUnit}`,
      isApproximate: false,
      missingHousehold: false,
    };
  }

  const household = ingredient.householdMeasure?.trim();
  if (!household) {
    return {
      text: '——',
      isApproximate: true,
      missingHousehold: true,
    };
  }

  return {
    text: household,
    isApproximate: true,
    missingHousehold: false,
  };
}

/** 判断配方是否至少有一项原料提供了容器参考用量 */
export function hasAnyHouseholdMeasure(
  ingredients: Pick<IngredientItem, 'householdMeasure'>[]
): boolean {
  return ingredients.some((item) => Boolean(item.householdMeasure?.trim()));
}
