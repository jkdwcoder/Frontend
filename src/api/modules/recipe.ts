import { withDataSource } from '@/api/adapter';
import { httpRequest } from '@/api/client';
import { mockDb } from '@/mock/db';
import type { BrewRecord, DrinkCategory, Recipe, SubCategory } from '@/types/models';

export const recipeApi = {
  getHome(currentUserId: string | null): Promise<{
    recommended: Recipe[];
    recentRecipes: Recipe[];
  }> {
    return withDataSource(
      () => mockDb.getHomeData(currentUserId),
      () => httpRequest('/recipes/home')
    );
  },

  listByCategory(category: DrinkCategory, subCategory?: SubCategory): Promise<Recipe[]> {
    return withDataSource(
      () => mockDb.listRecipesByCategory(category, subCategory),
      () => {
        const query = subCategory
          ? `?category=${category}&subCategory=${subCategory}`
          : `?category=${category}`;
        return httpRequest(`/recipes${query}`);
      }
    );
  },

  getDetail(
    id: string,
    currentUserId: string | null
  ): Promise<{
    recipe: Recipe | null;
    showcaseRecords: BrewRecord[];
    siblingRecipes: Recipe[];
  }> {
    return withDataSource(
      () => mockDb.getRecipeDetail(id, currentUserId),
      () => httpRequest(`/recipes/${id}`)
    );
  },

  create(
    input: Omit<Recipe, 'id' | 'reviewStatus' | 'createdAt' | 'updatedAt'>
  ): Promise<Recipe> {
    return withDataSource(
      () => mockDb.createRecipe(input),
      () =>
        httpRequest('/recipes', {
          method: 'POST',
          body: JSON.stringify(input),
        })
    );
  },

  approveMock(recipeId: string): Promise<Recipe | null> {
    return withDataSource(
      () => mockDb.approveMockRecipe(recipeId),
      () => httpRequest(`/recipes/${recipeId}/approve`, { method: 'POST' })
    );
  },

  listMine(userId: string): Promise<Recipe[]> {
    return withDataSource(
      () => mockDb.listMyRecipes(userId),
      () => httpRequest('/recipes/mine')
    );
  },

  listFavorites(): Promise<Recipe[]> {
    return withDataSource(
      () => mockDb.listFavorites(),
      () => httpRequest('/recipes/favorites')
    );
  },

  getFavoriteIds(): Promise<string[]> {
    return withDataSource(
      () => mockDb.getFavoriteIds(),
      () => httpRequest('/recipes/favorite-ids')
    );
  },

  toggleFavorite(recipeId: string): Promise<boolean> {
    return withDataSource(
      () => mockDb.toggleFavorite(recipeId),
      () => httpRequest(`/recipes/${recipeId}/favorite`, { method: 'POST' })
    );
  },
};
