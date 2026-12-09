import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { searchApi } from '@/api/modules/search';
import { DrinkIcon } from '@/components/DrinkIcon';
import { PhoneFrame } from '@/components/PhoneFrame';
import { RecipeCard } from '@/components/RecipeCard';
import type { Recipe } from '@/types/models';

const HISTORY_KEYWORDS = ['拿铁', '美式', '金汤力', '摩卡', '威士忌', '果咖'];

/**
 * P-03 搜索页（对应 YinShi (1).pdf 第 12 屏，003 V1.0 3.3 节）
 * 支持名称优先、原料次之检索；无结果兜底推荐 3-4 条配方。
 */
export default function SearchScreen() {
  const [keyword, setKeyword] = useState('');
  const [results, setResults] = useState<Recipe[]>([]);
  const [fallbacks, setFallbacks] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const run = async () => {
      setLoading(true);
      try {
        const res = await searchApi.search(keyword);
        if (!active) return;
        setResults(res.results);
        setFallbacks(res.fallbackRecommendations);
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [keyword]);

  const handleSelectChip = (word: string) => {
    setKeyword(word);
    if (Platform.OS !== 'web') Keyboard.dismiss();
  };

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/category');
  };

  const listHeader = (
    <View className="pb-2">
      {/* 顶部标题 */}
      <View className="flex-row items-center">
        <Pressable
          onPress={handleBack}
          accessibilityLabel="返回"
          className="min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl bg-muted-bg active:opacity-70"
        >
          <Ionicons name="chevron-back" size={22} color="#1F1A17" />
        </Pressable>
        <Text className="ml-4 text-2xl font-extrabold text-ink">搜索</Text>
      </View>

      {/* 搜索输入框 */}
      <View className="mt-4 min-h-[48px] flex-row items-center rounded-2xl bg-muted-bg/85 px-4 py-1.5">
        <Ionicons name="search-outline" size={20} color="#1F1A17" />
        <TextInput
          value={keyword}
          onChangeText={(t) => setKeyword(t.slice(0, 20))}
          placeholder="搜索配方或原料"
          placeholderTextColor="#9A918A"
          returnKeyType="search"
          className="ml-2.5 flex-1 py-2 text-sm text-ink"
        />
        {keyword.length > 0 ? (
          <Pressable
            onPress={() => setKeyword('')}
            accessibilityLabel="清空搜索"
            className="min-h-[36px] min-w-[36px] items-center justify-center active:opacity-70"
          >
            <Ionicons name="close-circle" size={18} color="#9A918A" />
          </Pressable>
        ) : null}
      </View>

      {/* 历史搜索 / 热门搜索 */}
      <Text className="mt-5 mb-2.5 text-xs font-medium text-ink-muted">
        历史搜索
      </Text>
      <View className="flex-row flex-wrap gap-2.5">
        {HISTORY_KEYWORDS.map((word) => {
          const selected = keyword.trim() === word;
          return (
            <Pressable
              key={word}
              onPress={() => handleSelectChip(word)}
              className={`min-h-[38px] items-center justify-center rounded-xl px-4 py-2 active:opacity-70 ${
                selected ? 'bg-brand-soft border border-brand' : 'bg-muted-bg/80'
              }`}
            >
              <Text
                className={`text-xs font-medium ${
                  selected ? 'text-brand' : 'text-ink-muted'
                }`}
              >
                {word}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text className="mt-6 mb-3 text-xl font-extrabold text-ink">
        {keyword.trim() ? `搜索结果（${results.length}）` : '搜索结果'}
      </Text>
    </View>
  );

  const listFooter = (
    <View className="mt-4 pb-8">
      <View className="items-center py-5">
        <DrinkIcon iconKey="jar" size={44} />
        <Text className="mt-3 text-xs text-ink-muted">
          {results.length === 0 && !loading
            ? '未找到匹配配方？看看下面的推荐'
            : '没有更多结果？看看下面的推荐'}
        </Text>
      </View>

      {fallbacks.map((item) => (
        <RecipeCard
          key={`fb-${item.id}`}
          recipe={item}
          onPress={() => router.push(`/recipe/${item.id}` as never)}
        />
      ))}
    </View>
  );

  return (
    <PhoneFrame>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1 bg-canvas"
      >
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={listHeader}
          ListFooterComponent={listFooter}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14 }}
          renderItem={({ item }) => (
            <RecipeCard
              recipe={item}
              onPress={() => router.push(`/recipe/${item.id}` as never)}
            />
          )}
        />
      </KeyboardAvoidingView>
    </PhoneFrame>
  );
}
