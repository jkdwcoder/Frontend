import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { recipeApi } from '@/api/modules/recipe';
import { DrinkIcon } from '@/components/DrinkIcon';
import { PhoneFrame } from '@/components/PhoneFrame';
import { useUserStore } from '@/stores/useUserStore';
import type { Recipe } from '@/types/models';

/**
 * P-13 我的收藏页（对应 YinShi (1).pdf 第 10 屏，003 V1.0 3.13 节）
 * 严格使用 FlatList 渲染列表，支持一键取消收藏并即时更新。
 */
export default function FavoritesScreen() {
  const toggleFavorite = useUserStore((s) => s.toggleFavorite);
  const [favorites, setFavorites] = useState<Recipe[]>([]);

  const load = useCallback(async () => {
    const list = await recipeApi.listFavorites();
    setFavorites(list);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const handleRemoveFavorite = async (recipeId: string) => {
    await toggleFavorite(recipeId);
    setFavorites((prev) => prev.filter((r) => r.id !== recipeId));
  };

  return (
    <PhoneFrame>
      <View className="flex-1 bg-canvas px-5 pt-3">
        <View className="mb-4 flex-row items-center">
          <Pressable
            onPress={() => {
              if (router.canGoBack()) router.back();
              else router.replace('/(tabs)/mine');
            }}
            accessibilityLabel="返回"
            className="min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl bg-muted-bg active:opacity-70"
          >
            <Ionicons name="chevron-back" size={22} color="#1F1A17" />
          </Pressable>
          <Text className="ml-4 text-2xl font-extrabold text-ink">我的收藏</Text>
        </View>

        <FlatList
          data={favorites}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 32 }}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push(`/recipe/${item.id}` as never)}
              className="mb-3.5 min-h-[82px] flex-row items-center rounded-3xl border border-black/5 bg-surface px-4 py-3.5 shadow-sm elevation-2 active:opacity-75"
            >
              <DrinkIcon iconKey={item.iconKey} size={56} />
              <View className="ml-3.5 flex-1">
                <Text className="text-lg font-extrabold text-ink">
                  {item.title}
                </Text>
                <Text className="mt-1 text-xs text-ink-muted">
                  {item.category === 'coffee' ? '咖啡' : '酒'} · {item.difficulty} ·{' '}
                  {item.estimatedTimeText}
                </Text>
              </View>
              <Pressable
                onPress={() => void handleRemoveFavorite(item.id)}
                accessibilityLabel="取消收藏"
                className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-70"
              >
                <Ionicons name="star" size={20} color="#E44214" />
              </Pressable>
            </Pressable>
          )}
          ListEmptyComponent={
            <View className="items-center py-16">
              <Text className="text-sm text-ink-muted">还没有收藏任何配方</Text>
              <Pressable
                onPress={() => router.replace('/(tabs)/category')}
                className="mt-4 min-h-[44px] items-center justify-center rounded-full bg-brand px-6 py-2.5 active:opacity-70"
              >
                <Text className="text-xs font-bold text-white">去分类页逛逛</Text>
              </Pressable>
            </View>
          }
        />
      </View>
    </PhoneFrame>
  );
}
