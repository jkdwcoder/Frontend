import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { recipeApi } from '@/api/modules/recipe';
import { DrinkIcon } from '@/components/DrinkIcon';
import { PhoneFrame } from '@/components/PhoneFrame';
import { WeeklyRhythmStrip } from '@/components/business/WeeklyRhythmStrip';
import { useAuthStore } from '@/stores/useAuthStore';
import type { Recipe } from '@/types/models';

/**
 * P-01 首页（对应 YinShi (1).pdf 第 4 屏，003 V1.0 3.1 节）
 * 单卡今日推荐 + 七天节律条（直跳制作日记）+ 最近做过（3 行）。
 */
export default function HomeScreen() {
  const user = useAuthStore((s) => s.user);
  const [recommended, setRecommended] = useState<Recipe | null>(null);
  const [recentRecipes, setRecentRecipes] = useState<Recipe[]>([]);

  const loadHome = useCallback(async () => {
    try {
      const data = await recipeApi.getHome(user?.id ?? 'u-001');
      setRecommended(data.recommended[0] ?? null);
      setRecentRecipes(data.recentRecipes.slice(0, 3));
    } catch {
      // 弱网或异常时保持现有内容不白屏
    }
  }, [user?.id]);

  useFocusEffect(
    useCallback(() => {
      void loadHome();
    }, [loadHome])
  );

  const streakDays = user?.streakDays ?? 12;

  return (
    <PhoneFrame edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 28 }}
        className="flex-1 bg-canvas px-5 pt-3"
      >
        {/* 品牌头与连续天数 */}
        <View className="flex-row items-center justify-between">
          <Pressable
            onPress={() => router.push('/(tabs)/mine')}
            className="min-h-[44px] flex-row items-center active:opacity-70"
          >
            <DrinkIcon iconKey="bean" size={34} />
            <Text className="ml-2.5 text-2xl font-extrabold text-ink">饮时</Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/diary' as never)}
            className="min-h-[44px] min-w-[56px] flex-row items-center justify-end active:opacity-70"
          >
            <Ionicons name="contrast" size={16} color="#E44214" />
            <Text className="ml-1.5 text-base font-bold text-brand">
              {streakDays}
            </Text>
          </Pressable>
        </View>

        {/* 七天节律条 */}
        <WeeklyRhythmStrip
          activeDayIndex={3}
          onPress={() => router.push('/diary' as never)}
        />

        {/* 今日推荐单卡 */}
        {recommended ? (
          <Pressable
            onPress={() => router.push(`/recipe/${recommended.id}` as never)}
            className="mt-5 rounded-3xl bg-cream p-5 shadow-sm elevation-2 active:opacity-80"
          >
            <Text className="text-base font-bold text-brand">今日推荐</Text>
            <View className="mt-3.5 flex-row items-center justify-between">
              <View className="flex-1 flex-row items-center">
                <DrinkIcon iconKey={recommended.iconKey} size={58} />
                <View className="ml-4 flex-1">
                  <Text className="text-xl font-extrabold text-ink">
                    {recommended.title}
                  </Text>
                  <Text className="mt-1 text-xs text-ink-muted">
                    {recommended.difficulty} · {recommended.estimatedTimeText}
                  </Text>
                </View>
              </View>
              <View className="ml-3 min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl bg-surface shadow-sm elevation-2">
                <Ionicons name="chevron-forward" size={22} color="#E44214" />
              </View>
            </View>
          </Pressable>
        ) : null}

        {/* 最近做过 */}
        {recentRecipes.length > 0 ? (
          <View className="mt-8">
            <Text className="mb-3.5 text-base font-bold text-ink-muted">
              最近做过
            </Text>
            {recentRecipes.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => router.push(`/recipe/${item.id}` as never)}
                className="mb-3.5 min-h-[68px] flex-row items-center justify-between rounded-card border border-black/5 bg-surface px-5 py-3.5 shadow-sm elevation-2 active:opacity-70"
              >
                <View className="flex-1 pr-3">
                  <Text className="text-lg font-bold text-ink">{item.title}</Text>
                </View>
                <DrinkIcon iconKey={item.iconKey} size={46} />
              </Pressable>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </PhoneFrame>
  );
}
