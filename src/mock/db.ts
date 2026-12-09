import AsyncStorage from '@react-native-async-storage/async-storage';
import { isRecoverable, isVisibleInShowcase } from '@/domain/permission';
import type {
  BrewRecord,
  DrinkCategory,
  Recipe,
  SubCategory,
  UserAccount,
  UserProfile,
  Visibility,
} from '@/types/models';
import {
  SEED_FAVORITE_IDS,
  SEED_PROFILE,
  SEED_RECIPES,
  SEED_RECORDS,
  SEED_USER,
} from './seed';

const MOCK_DB_STORAGE_KEY = 'yinshi_mock_db_v2';

interface MockDbState {
  user: UserAccount;
  profile: UserProfile;
  recipes: Recipe[];
  records: BrewRecord[];
  favoriteIds: string[];
}

let state: MockDbState | null = null;

async function ensureLoaded(): Promise<MockDbState> {
  if (state) return state;
  try {
    const raw = await AsyncStorage.getItem(MOCK_DB_STORAGE_KEY);
    if (raw) {
      state = JSON.parse(raw) as MockDbState;
      return state;
    }
  } catch {
    // 忽略读取异常，回退到初始种子数据
  }
  state = {
    user: { ...SEED_USER },
    profile: { ...SEED_PROFILE },
    recipes: SEED_RECIPES.map((r) => ({ ...r })),
    records: SEED_RECORDS.map((r) => ({ ...r })),
    favoriteIds: [...SEED_FAVORITE_IDS],
  };
  await persist();
  return state;
}

async function persist(): Promise<void> {
  if (!state) return;
  try {
    await AsyncStorage.setItem(MOCK_DB_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // 忽略持久化异常
  }
}

export const mockDb = {
  async getUser(): Promise<UserAccount> {
    const db = await ensureLoaded();
    return { ...db.user };
  },

  async getProfile(): Promise<UserProfile> {
    const db = await ensureLoaded();
    return { ...db.profile };
  },

  async updateProfile(patch: Partial<UserProfile>, nickname?: string): Promise<{
    user: UserAccount;
    profile: UserProfile;
  }> {
    const db = await ensureLoaded();
    db.profile = { ...db.profile, ...patch };
    if (nickname !== undefined && nickname.trim()) {
      db.user = { ...db.user, nickname: nickname.trim() };
    }
    await persist();
    return { user: { ...db.user }, profile: { ...db.profile } };
  },

  async requestAccountDeletion(): Promise<UserAccount> {
    const db = await ensureLoaded();
    db.user = { ...db.user, accountStatus: 'deletion_pending' };
    await persist();
    return { ...db.user };
  },

  async getHomeData(currentUserId: string | null): Promise<{
    recommended: Recipe[];
    recentRecipes: Recipe[];
  }> {
    const db = await ensureLoaded();
    const visible = db.recipes.filter(
      (r) => r.visibility === 'public' && r.reviewStatus === 'approved'
    );
    const filtered = visible.filter((r) => {
      if (r.category === 'alcohol' && !db.profile.isAdultConfirmed) {
        return false;
      }
      if (db.profile.categoryPreferences.length > 0) {
        return db.profile.categoryPreferences.includes(r.category);
      }
      return true;
    });
    const pool = filtered.length > 0 ? filtered : visible;
    const flatWhite = pool.find((r) => r.id === 'r-oat-flat-white');
    const recommended = flatWhite
      ? [flatWhite, ...pool.filter((r) => r.id !== 'r-oat-flat-white')].slice(0, 8)
      : pool.slice(0, 8);

    // 最近做过：最多 3 条且去重
    const recentRecipes: Recipe[] = [];
    if (currentUserId) {
      const seen = new Set<string>();
      const userRecords = db.records
        .filter((rec) => rec.userId === currentUserId && rec.recordStatus === 'active')
        .sort((a, b) => b.finishedAt - a.finishedAt);

      for (const rec of userRecords) {
        if (!seen.has(rec.recipeId)) {
          const found = db.recipes.find((r) => r.id === rec.recipeId);
          if (found) {
            seen.add(rec.recipeId);
            recentRecipes.push(found);
          }
        }
        if (recentRecipes.length >= 3) break;
      }
      // 补足设计稿默认展示的最近 3 条（若用户刚启动仅有桂花拿铁等）
      const fallbackIds = ['r-osmanthus-americano', 'r-butter-latte', 'r-oat-flat-white'];
      for (const fid of fallbackIds) {
        if (recentRecipes.length >= 3) break;
        if (!seen.has(fid)) {
          const found = db.recipes.find((r) => r.id === fid);
          if (found) {
            seen.add(fid);
            recentRecipes.push(found);
          }
        }
      }
    }

    return { recommended, recentRecipes };
  },

  async listRecipesByCategory(
    category: DrinkCategory,
    subCategory?: SubCategory
  ): Promise<Recipe[]> {
    const db = await ensureLoaded();
    return db.recipes.filter(
      (r) =>
        r.visibility === 'public' &&
        r.reviewStatus === 'approved' &&
        r.category === category &&
        (!subCategory || r.subCategory === subCategory)
    );
  },

  async searchRecipes(keyword: string, category?: DrinkCategory | 'all'): Promise<{
    results: Recipe[];
    fallbackRecommendations: Recipe[];
  }> {
    const db = await ensureLoaded();
    const q = keyword.trim().slice(0, 20).toLowerCase();
    const pool = db.recipes.filter(
      (r) =>
        r.visibility === 'public' &&
        r.reviewStatus === 'approved' &&
        (!category || category === 'all' || r.category === category)
    );

    if (!q) {
      return { results: pool.slice(0, 6), fallbackRecommendations: pool.slice(0, 4) };
    }

    const exact: Recipe[] = [];
    const fuzzy: Recipe[] = [];
    const byIngredient: Recipe[] = [];

    for (const r of pool) {
      const titleLower = r.title.toLowerCase();
      if (titleLower === q) {
        exact.push(r);
      } else if (titleLower.includes(q) || r.tags.some((t) => t.toLowerCase().includes(q))) {
        fuzzy.push(r);
      } else if (r.ingredients.some((i) => i.name.toLowerCase().includes(q))) {
        byIngredient.push(r);
      }
    }

    const results = [...exact, ...fuzzy, ...byIngredient];
    const fallbackRecommendations = pool.filter((r) => !results.includes(r)).slice(0, 4);
    return { results, fallbackRecommendations };
  },

  async getRecipeDetail(
    id: string,
    currentUserId: string | null
  ): Promise<{
    recipe: Recipe | null;
    showcaseRecords: BrewRecord[];
    siblingRecipes: Recipe[];
  }> {
    const db = await ensureLoaded();
    const recipe = db.recipes.find((r) => r.id === id) ?? null;
    if (!recipe) return { recipe: null, showcaseRecords: [], siblingRecipes: [] };
    if (recipe.reviewStatus === 'removed' && recipe.authorId !== currentUserId) {
      return { recipe: null, showcaseRecords: [], siblingRecipes: [] };
    }
    if (recipe.visibility === 'private' && recipe.authorId !== currentUserId) {
      return { recipe: null, showcaseRecords: [], siblingRecipes: [] };
    }

    const showcaseRecords = db.records
      .filter((rec) => rec.recipeId === id && isVisibleInShowcase(rec))
      .sort((a, b) => b.createdAt - a.createdAt);

    const siblingRecipes = db.recipes.filter(
      (r) =>
        r.visibility === 'public' &&
        r.reviewStatus === 'approved' &&
        r.subCategory === recipe.subCategory
    );

    return { recipe: { ...recipe }, showcaseRecords, siblingRecipes };
  },

  async createRecipe(
    input: Omit<Recipe, 'id' | 'reviewStatus' | 'createdAt' | 'updatedAt'>
  ): Promise<Recipe> {
    const db = await ensureLoaded();
    const now = Date.now();
    const created: Recipe = {
      ...input,
      id: `r-ugc-${now}`,
      reviewStatus: input.visibility === 'public' ? 'pending' : 'not_required',
      createdAt: now,
      updatedAt: now,
    };
    db.recipes.unshift(created);
    await persist();
    return { ...created };
  },

  async approveMockRecipe(recipeId: string): Promise<Recipe | null> {
    const db = await ensureLoaded();
    const target = db.recipes.find((r) => r.id === recipeId);
    if (!target) return null;
    target.reviewStatus = 'approved';
    target.updatedAt = Date.now();
    await persist();
    return { ...target };
  },

  async listMyRecipes(userId: string): Promise<Recipe[]> {
    const db = await ensureLoaded();
    return db.recipes
      .filter((r) => r.authorId === userId)
      .sort((a, b) => b.createdAt - a.createdAt);
  },

  async listFavorites(): Promise<Recipe[]> {
    const db = await ensureLoaded();
    return db.recipes.filter((r) => db.favoriteIds.includes(r.id));
  },

  async getFavoriteIds(): Promise<string[]> {
    const db = await ensureLoaded();
    return [...db.favoriteIds];
  },

  async toggleFavorite(recipeId: string): Promise<boolean> {
    const db = await ensureLoaded();
    const exists = db.favoriteIds.includes(recipeId);
    if (exists) {
      db.favoriteIds = db.favoriteIds.filter((id) => id !== recipeId);
    } else {
      db.favoriteIds.unshift(recipeId);
    }
    await persist();
    return !exists;
  },

  async createRecord(
    input: Omit<BrewRecord, 'id' | 'reviewStatus' | 'recordStatus' | 'deletedAt' | 'createdAt' | 'updatedAt'>
  ): Promise<BrewRecord> {
    const db = await ensureLoaded();
    if (input.idempotencyKey) {
      const existing = db.records.find((r) => r.idempotencyKey === input.idempotencyKey);
      if (existing) return { ...existing };
    }
    const now = Date.now();
    const created: BrewRecord = {
      ...input,
      id: `rec-${now}`,
      reviewStatus: input.visibility === 'public' ? 'pending' : 'not_required',
      recordStatus: 'active',
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    db.records.unshift(created);
    await persist();
    return { ...created };
  },

  async listMyRecords(userId: string, includeDeleted: boolean = false): Promise<BrewRecord[]> {
    const db = await ensureLoaded();
    const now = Date.now();
    return db.records
      .filter((r) => {
        if (r.userId !== userId) return false;
        if (r.recordStatus === 'active') return !includeDeleted;
        return includeDeleted && isRecoverable(r, now);
      })
      .sort((a, b) => b.finishedAt - a.finishedAt);
  },

  async getRecordDetail(id: string, userId: string | null): Promise<BrewRecord | null> {
    const db = await ensureLoaded();
    const found = db.records.find((r) => r.id === id) ?? null;
    if (!found) return null;
    if (found.visibility === 'private' && found.userId !== userId) return null;
    return { ...found };
  },

  async updateRecord(
    id: string,
    patch: { moodText?: string; images?: string[] }
  ): Promise<BrewRecord | null> {
    const db = await ensureLoaded();
    const found = db.records.find((r) => r.id === id);
    if (!found) return null;
    if (patch.moodText !== undefined) found.moodText = patch.moodText;
    if (patch.images !== undefined) found.images = patch.images;
    found.updatedAt = Date.now();
    await persist();
    return { ...found };
  },

  async switchRecordVisibility(id: string, visibility: Visibility): Promise<BrewRecord | null> {
    const db = await ensureLoaded();
    const found = db.records.find((r) => r.id === id);
    if (!found) return null;
    found.visibility = visibility;
    if (visibility === 'public') {
      found.reviewStatus = 'pending';
    }
    found.updatedAt = Date.now();
    await persist();
    return { ...found };
  },

  async approveMockRecord(id: string): Promise<BrewRecord | null> {
    const db = await ensureLoaded();
    const found = db.records.find((r) => r.id === id);
    if (!found) return null;
    found.reviewStatus = 'approved';
    found.updatedAt = Date.now();
    await persist();
    return { ...found };
  },

  async softDeleteRecord(id: string): Promise<BrewRecord | null> {
    const db = await ensureLoaded();
    const found = db.records.find((r) => r.id === id);
    if (!found) return null;
    found.recordStatus = 'deleted';
    found.deletedAt = Date.now();
    found.updatedAt = Date.now();
    await persist();
    return { ...found };
  },

  async restoreRecord(id: string): Promise<BrewRecord | null> {
    const db = await ensureLoaded();
    const found = db.records.find((r) => r.id === id);
    if (!found || !isRecoverable(found)) return null;
    found.recordStatus = 'active';
    found.deletedAt = null;
    found.updatedAt = Date.now();
    await persist();
    return { ...found };
  },
};
