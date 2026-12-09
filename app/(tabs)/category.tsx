import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { recipeApi } from '@/api/modules/recipe';
import { DrinkIcon } from '@/components/DrinkIcon';
import { PhoneFrame } from '@/components/PhoneFrame';
import { ALCOHOL_SUBCATEGORIES, COFFEE_SUBCATEGORIES } from '@/mock/seed';
import type { DrinkCategory, SubCategory } from '@/types/models';

/**
 * P-02 分类页（对应 YinShi (1).pdf 第 5、9 屏，003 V1.0 3.2 节 & DQ-03 类卡直达）
 */
export default function CategoryScreen() {
  const [activeCategory, setActiveCategory] = useState<DrinkCategory>('coffee');

  const items =
    activeCategory === 'coffee' ? COFFEE_SUBCATEGORIES : ALCOHOL_SUBCATEGORIES;

  const handlePressSubCategory = async (sub: SubCategory) => {
    try {
      const list = await recipeApi.listByCategory(activeCategory, sub);
      if (list.length > 0) {
        router.push(`/recipe/${list[0].id}` as never);
      } else {
        router.push('/search');
      }
    } catch {
      router.push('/search');
    }
  };

  return (
    <PhoneFrame edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 28 }}
        className="flex-1 bg-canvas px-5 pt-4"
      >
        {/* 标题 */}
        <Text className="text-2xl font-extrabold text-ink">分类</Text>

        {/* 顶部搜索入口 */}
        <Pressable
          onPress={() => router.push('/search')}
          accessibilityLabel="搜索配方或原料"
          className="mt-4 min-h-[48px] flex-row items-center rounded-2xl bg-muted-bg/85 px-4 py-3 active:opacity-70"
        >
          <Ionicons name="search-outline" size={20} color="#1F1A17" />
          <Text className="ml-2.5 text-sm text-ink-muted">搜索配方或原料</Text>
        </Pressable>

        {/* 一级大类切换：咖啡 / 酒 */}
        <View className="mt-5 flex-row gap-3.5">
          {(
            [
              { key: 'coffee' as const, label: '咖啡' },
              { key: 'alcohol' as const, label: '酒' },
            ]
          ).map((tab) => {
            const active = activeCategory === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveCategory(tab.key)}
                className={`flex-1 min-h-[60px] items-center justify-center rounded-2xl py-4 active:opacity-70 ${
                  active
                    ? 'bg-brand shadow-md elevation-4'
                    : 'bg-muted-bg/80'
                }`}
              >
                <Text
                  className={`text-lg font-bold ${
                    active ? 'text-white' : 'text-ink-muted'
                  }`}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* 二级类目两列网格 */}
        <Text className="mt-7 mb-4 text-xl font-extrabold text-ink">
          {activeCategory === 'coffee' ? '咖啡' : '酒'}
        </Text>

        <View className="flex-row flex-wrap justify-between">
          {items.map((item) => (
            <Pressable
              key={item.key}
              onPress={() => void handlePressSubCategory(item.key)}
              style={{ width: '48%' }}
              className="mb-4 min-h-[144px] items-center justify-center rounded-3xl border border-black/5 bg-surface px-4 py-5 shadow-sm elevation-2 active:opacity-70"
            >
              <DrinkIcon iconKey={item.iconKey} size={64} />
              <Text className="mt-3.5 text-base font-bold text-ink">
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </PhoneFrame>
  );
}
