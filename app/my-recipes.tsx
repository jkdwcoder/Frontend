import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { USE_MOCK } from '@/api/adapter';
import { recipeApi } from '@/api/modules/recipe';
import { DrinkIcon } from '@/components/DrinkIcon';
import { PhoneFrame } from '@/components/PhoneFrame';
import { useAuthStore } from '@/stores/useAuthStore';
import type { Recipe } from '@/types/models';

function getRecipeStatusLabel(recipe: Recipe): {
  text: string;
  bgClass: string;
  textClass: string;
} {
  if (recipe.visibility === 'private') {
    return { text: '私密', bgClass: 'bg-muted-bg', textClass: 'text-ink-muted' };
  }
  if (recipe.reviewStatus === 'approved') {
    return {
      text: '已通过',
      bgClass: 'bg-emerald-50',
      textClass: 'text-emerald-700',
    };
  }
  if (recipe.reviewStatus === 'pending') {
    return {
      text: '审核中',
      bgClass: 'bg-amber-50',
      textClass: 'text-amber-700',
    };
  }
  if (recipe.reviewStatus === 'rejected') {
    return { text: '未通过', bgClass: 'bg-red-50', textClass: 'text-red-700' };
  }
  return { text: '已下架', bgClass: 'bg-muted-bg', textClass: 'text-ink-muted' };
}

/**
 * P-14 我创建的配方页（对应 YinShi (1).pdf 第 16 屏，003 V1.0 3.14 节）
 * 严格使用 FlatList，卡片右上角展示审核状态角标。
 */
export default function MyRecipesScreen() {
  const user = useAuthStore((s) => s.user);
  const [recipes, setRecipes] = useState<Recipe[]>([]);

  const load = useCallback(async () => {
    const list = await recipeApi.listMine(user?.id ?? 'u-001');
    setRecipes(list);
  }, [user?.id]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const handleMockApprove = async (recipeId: string) => {
    await recipeApi.approveMock(recipeId);
    await load();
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
          <Text className="ml-4 text-2xl font-extrabold text-ink">
            我创建的配方
          </Text>
        </View>

        <FlatList
          data={recipes}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 32 }}
          renderItem={({ item }) => {
            const status = getRecipeStatusLabel(item);
            return (
              <Pressable
                onPress={() => router.push(`/recipe/${item.id}` as never)}
                className="mb-3.5 rounded-3xl border border-black/5 bg-surface px-4 py-3.5 shadow-sm elevation-2 active:opacity-75"
              >
                <View className="flex-row items-center">
                  <DrinkIcon iconKey={item.iconKey} size={56} />
                  <View className="ml-3.5 flex-1">
                    <View className="flex-row items-center justify-between">
                      <Text className="flex-1 pr-2 text-lg font-extrabold text-ink">
                        {item.title}
                      </Text>
                      <View className={`rounded-full px-2.5 py-0.5 ${status.bgClass}`}>
                        <Text className={`text-[11px] font-bold ${status.textClass}`}>
                          {status.text}
                        </Text>
                      </View>
                    </View>
                    <Text className="mt-1 text-xs text-ink-muted">
                      {item.category === 'coffee' ? '咖啡' : '酒'} · {item.difficulty} ·{' '}
                      {item.estimatedTimeText}
                    </Text>
                  </View>
                </View>

                {USE_MOCK &&
                item.visibility === 'public' &&
                item.reviewStatus === 'pending' ? (
                  <Pressable
                    onPress={() => void handleMockApprove(item.id)}
                    className="mt-3 min-h-[36px] self-end rounded-xl border border-brand/30 bg-brand-soft px-3 py-1.5 active:opacity-70"
                  >
                    <Text className="text-xs font-semibold text-brand">
                      [Mock] 模拟过审并公开检索
                    </Text>
                  </Pressable>
                ) : null}
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <View className="items-center py-16">
              <Text className="text-sm text-ink-muted">还没有创建过原创配方</Text>
              <Pressable
                onPress={() => router.replace('/(tabs)/add')}
                className="mt-4 min-h-[44px] items-center justify-center rounded-full bg-brand px-6 py-2.5 active:opacity-70"
              >
                <Text className="text-xs font-bold text-white">去添加第一份配方</Text>
              </Pressable>
            </View>
          }
        />
      </View>
    </PhoneFrame>
  );
}
