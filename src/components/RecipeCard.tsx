import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { Recipe } from '@/types/models';
import { DrinkIcon } from './DrinkIcon';

interface RecipeCardProps {
  recipe: Recipe;
  onPress: () => void;
  rightBadge?: string;
}

export function RecipeCard({ recipe, onPress, rightBadge }: RecipeCardProps) {
  const categoryText = recipe.category === 'coffee' ? '咖啡' : '酒';

  return (
    <Pressable
      onPress={onPress}
      className="mb-3 min-h-[76px] flex-row items-center rounded-card border border-black/5 bg-surface px-4 py-3.5 shadow-sm elevation-2 active:opacity-70"
    >
      <DrinkIcon iconKey={recipe.iconKey} size={52} />
      <View className="ml-3.5 flex-1">
        <View className="flex-row items-center flex-wrap gap-2">
          <Text className="text-base font-bold text-ink">{recipe.title}</Text>
          {recipe.category === 'alcohol' && (
            <View className="rounded-full bg-amber-100 px-2 py-0.5">
              <Text className="text-[11px] font-medium text-amber-800">含酒精</Text>
            </View>
          )}
        </View>
        <Text className="mt-1 text-xs text-ink-muted">
          {categoryText} · {recipe.difficulty} · {recipe.estimatedTimeText}
        </Text>
      </View>
      {rightBadge ? (
        <View className="ml-2 rounded-full bg-muted-bg px-2.5 py-1">
          <Text className="text-xs font-medium text-ink-muted">{rightBadge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}
