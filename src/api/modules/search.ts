import { withDataSource } from '@/api/adapter';
import { httpRequest } from '@/api/client';
import { mockDb } from '@/mock/db';
import type { DrinkCategory, Recipe } from '@/types/models';

export const searchApi = {
  search(
    keyword: string,
    category: DrinkCategory | 'all' = 'all'
  ): Promise<{ results: Recipe[]; fallbackRecommendations: Recipe[] }> {
    return withDataSource(
      () => mockDb.searchRecipes(keyword, category),
      () =>
        httpRequest(
          `/search?q=${encodeURIComponent(keyword)}&category=${category}`
        )
    );
  },
};
