/** 计量视图模式：标准基准(ml/g) 或 家用容器近似参考 */
export type MeasurementMode = 'standard' | 'household';

/** 内容可见意愿，独立于审核状态 */
export type Visibility = 'private' | 'public';

/** 平台审核状态 */
export type ReviewStatus =
  | 'not_required'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'removed';

/** 制作记录生命周期状态 */
export type RecordStatus = 'active' | 'deleted';

/** 饮品一级分类 */
export type DrinkCategory = 'coffee' | 'alcohol';

export type CoffeeSubCategory =
  | 'espresso'
  | 'americano'
  | 'latte'
  | 'cappuccino'
  | 'flat_white'
  | 'macchiato'
  | 'mocha'
  | 'fruit_coffee';

export type AlcoholSubCategory =
  | 'vodka'
  | 'gin'
  | 'rum'
  | 'tequila'
  | 'whiskey'
  | 'brandy';

export type SubCategory = CoffeeSubCategory | AlcoholSubCategory;

export type DifficultyLevel = '入门' | '新手友好' | '进阶';

/** 卡通图标标识 */
export type IconKey =
  | 'bean'
  | 'cold_brew'
  | 'espresso'
  | 'americano'
  | 'latte'
  | 'cappuccino'
  | 'flat_white'
  | 'macchiato'
  | 'mocha'
  | 'fruit_coffee'
  | 'vodka'
  | 'gin'
  | 'rum'
  | 'tequila'
  | 'whiskey'
  | 'brandy'
  | 'water_glass'
  | 'jar';

export type TimerKind = 'active' | 'wait';

export type TimerStatus = 'idle' | 'running' | 'paused' | 'completed';

export type AccountStatus = 'active' | 'deletion_pending' | 'deleted';

export interface UserAccount {
  id: string;
  displayId: string;
  nickname: string;
  phoneMasked: string;
  avatarKey: IconKey;
  streakDays: number;
  accountStatus: AccountStatus;
  createdAt: number;
}

export interface UserProfile {
  userId: string;
  ageRange: string;
  isAdultConfirmed: boolean;
  flavorPreferences: string[];
  categoryPreferences: DrinkCategory[];
  gearList: string[];
  defaultMeasurement: MeasurementMode;
  hasCompletedOnboarding: boolean;
}

export interface IngredientItem {
  id: string;
  name: string;
  subtitle?: string;
  standardAmount: number;
  standardUnit: 'ml' | 'g';
  householdMeasure?: string;
  iconKey?: IconKey;
  order: number;
}

export interface ToolItem {
  id: string;
  name: string;
  subtitle?: string;
  required: boolean;
  iconKey?: IconKey;
  order: number;
}

export interface RecipeStep {
  id: string;
  order: number;
  shortTitle: string;
  instruction: string;
  tip?: string;
  timerKind?: TimerKind;
  /** 操作倒计时为秒(10-600)，等待提醒为秒(60-86400) */
  timerSeconds?: number;
  /** 本步涉及的原料 ID 列表 */
  ingredientIds?: string[];
}

export interface Recipe {
  id: string;
  title: string;
  category: DrinkCategory;
  subCategory: SubCategory;
  iconKey: IconKey;
  estimatedTimeText: string;
  servingsText: string;
  difficulty: DifficultyLevel;
  authorId: string;
  visibility: Visibility;
  reviewStatus: ReviewStatus;
  rejectReason?: string;
  ingredients: IngredientItem[];
  tools: ToolItem[];
  steps: RecipeStep[];
  tags: string[];
  createdAt: number;
  updatedAt: number;
}

export interface TimerTask {
  id: string;
  recipeId: string;
  stepId: string;
  stepOrder: number;
  stepTitle: string;
  kind: TimerKind;
  initialDurationMs: number;
  startedAt: number | null;
  targetEndAt: number | null;
  pausedRemainingMs: number | null;
  status: TimerStatus;
}

export interface BrewRecord {
  id: string;
  userId: string;
  authorNickname: string;
  recipeId: string;
  recipeTitle: string;
  recipeCategory: DrinkCategory;
  measurementMode: MeasurementMode;
  startedAt: number;
  finishedAt: number;
  moodText: string;
  images: string[];
  visibility: Visibility;
  reviewStatus: ReviewStatus;
  recordStatus: RecordStatus;
  deletedAt: number | null;
  idempotencyKey?: string;
  createdAt: number;
  updatedAt: number;
}

export interface BrewProgressSnapshot {
  recipeId: string;
  recipeTitle: string;
  currentStepIndex: number;
  measurementMode: MeasurementMode;
  startedAt: number;
  updatedAt: number;
}

export interface PendingAuthAction {
  type: 'create_record' | 'create_recipe' | 'edit_profile' | 'edit_record';
  redirectTo: string;
  payload?: Record<string, unknown>;
}

export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

export interface UgcRecipeDraft {
  title: string;
  category: DrinkCategory | null;
  subCategory: SubCategory | null;
  ingredients: Array<{
    name: string;
    standardAmount: string;
    standardUnit: 'ml' | 'g';
    householdMeasure: string;
  }>;
  tools: Array<{
    name: string;
    required: boolean;
  }>;
  steps: Array<{
    shortTitle: string;
    instruction: string;
    timerKind?: TimerKind;
    timerMinutes: number;
    timerSeconds: number;
  }>;
  visibility: Visibility;
}
