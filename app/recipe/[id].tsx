import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { recipeApi } from '@/api/modules/recipe';
import {
  AlcoholAgeGateModal,
  AlcoholWarningBanner,
} from '@/components/AlcoholWarningBanner';
import { ConfirmModal } from '@/components/ConfirmModal';
import { DrinkIcon } from '@/components/DrinkIcon';
import { PhoneFrame } from '@/components/PhoneFrame';
import { IngredientMeasurementSection } from '@/components/business/IngredientMeasurementSection';
import { needsAlcoholAgeGate } from '@/domain/permission';
import { useAuthStore } from '@/stores/useAuthStore';
import { useBrewingStore } from '@/stores/useBrewingStore';
import { useUserStore } from '@/stores/useUserStore';
import type { BrewRecord, MeasurementMode, Recipe } from '@/types/models';

/**
 * P-04 配方详情页（对应 YinShi (1).pdf 第 8 屏，003 V1.0 3.4 节）
 * 含：同品类横滑切换（DQ-03）、收藏星标（DQ-04）、双轨计量、酒类提示与年龄拦截、晒单区（F-012）。
 */
export default function RecipeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useAuthStore((s) => s.user);
  const profile = useUserStore((s) => s.profile);
  const favoriteIds = useUserStore((s) => s.favoriteIds);
  const toggleFavorite = useUserStore((s) => s.toggleFavorite);
  const confirmAdult = useUserStore((s) => s.confirmAdult);
  const brewingProgress = useBrewingStore((s) => s.progress);
  const startBrewing = useBrewingStore((s) => s.startBrewing);
  const resumeOrKeepProgress = useBrewingStore((s) => s.resumeOrKeepProgress);

  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [showcaseRecords, setShowcaseRecords] = useState<BrewRecord[]>([]);
  const [siblings, setSiblings] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<MeasurementMode>(
    profile?.defaultMeasurement ?? 'household'
  );
  const [checkedTools, setCheckedTools] = useState<string[]>([]);
  const [ageGateVisible, setAgeGateVisible] = useState(false);
  const [resumeModalVisible, setResumeModalVisible] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const res = await recipeApi.getDetail(id, user?.id ?? null);
        if (!active) return;
        setRecipe(res.recipe);
        setShowcaseRecords(res.showcaseRecords);
        setSiblings(res.siblingRecipes);
        setCheckedTools([]);
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [id, user?.id]);

  const isFavorite = recipe ? favoriteIds.includes(recipe.id) : false;
  const hasSavedProgress = Boolean(
    recipe && brewingProgress && brewingProgress.recipeId === recipe.id
  );

  const proceedToBrew = async (resume: boolean) => {
    if (!recipe) return;
    if (resume) {
      await resumeOrKeepProgress(recipe, mode);
    } else {
      await startBrewing(recipe, mode);
    }
    router.push(`/brew/${recipe.id}` as never);
  };

  const handleStartPress = () => {
    if (!recipe || recipe.steps.length === 0) return;
    if (needsAlcoholAgeGate(recipe, profile)) {
      setAgeGateVisible(true);
      return;
    }
    if (hasSavedProgress) {
      setResumeModalVisible(true);
      return;
    }
    void proceedToBrew(false);
  };

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/home');
  };

  if (loading) {
    return (
      <PhoneFrame>
        <View className="flex-1 items-center justify-center bg-canvas">
          <Text className="text-sm text-ink-muted">正在加载配方...</Text>
        </View>
      </PhoneFrame>
    );
  }

  if (!recipe) {
    return (
      <PhoneFrame>
        <View className="flex-1 items-center justify-center bg-canvas px-6">
          <Text className="text-lg font-bold text-ink">该配方暂不可访问或已下架</Text>
          <Pressable
            onPress={() => router.replace('/(tabs)/category')}
            className="mt-5 min-h-[44px] items-center justify-center rounded-full bg-brand px-6 py-3 active:opacity-70"
          >
            <Text className="text-sm font-bold text-white">返回分类页</Text>
          </Pressable>
        </View>
      </PhoneFrame>
    );
  }

  return (
    <PhoneFrame>
      <View className="flex-1 bg-canvas">
        {/* 顶部栏 */}
        <View className="flex-row items-center justify-between px-5 pb-2 pt-3">
          <View className="flex-row items-center">
            <Pressable
              onPress={handleBack}
              accessibilityLabel="返回"
              className="min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl bg-muted-bg active:opacity-70"
            >
              <Ionicons name="chevron-back" size={22} color="#1F1A17" />
            </Pressable>
            <Text className="ml-4 text-xl font-extrabold text-ink">配方</Text>
          </View>

          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={() => void toggleFavorite(recipe.id)}
              accessibilityLabel={isFavorite ? '取消收藏' : '收藏配方'}
              className="min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl bg-muted-bg active:opacity-70"
            >
              <Ionicons
                name={isFavorite ? 'star' : 'star-outline'}
                size={21}
                color={isFavorite ? '#E44214' : '#1F1A17'}
              />
            </Pressable>
            <Pressable
              onPress={() => router.push('/(tabs)/add')}
              accessibilityLabel="创建新配方"
              className="min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl bg-muted-bg active:opacity-70"
            >
              <Ionicons name="add" size={24} color="#1F1A17" />
            </Pressable>
          </View>
        </View>

        {/* DQ-03 同品类横滑切换条 */}
        {siblings.length > 1 ? (
          <View className="px-5 py-1.5">
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View className="flex-row gap-2">
                {siblings.map((sib) => {
                  const active = sib.id === recipe.id;
                  return (
                    <Pressable
                      key={sib.id}
                      onPress={() => {
                        if (!active) router.replace(`/recipe/${sib.id}` as never);
                      }}
                      className={`min-h-[36px] items-center justify-center rounded-full px-3.5 py-1.5 active:opacity-70 ${
                        active ? 'bg-ink' : 'bg-muted-bg'
                      }`}
                    >
                      <Text
                        className={`text-xs font-semibold ${
                          active ? 'text-white' : 'text-ink-muted'
                        }`}
                      >
                        {sib.title}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          </View>
        ) : null}

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 24 }}
        >
          {/* 配方头卡 */}
          <View className="mx-5 mt-3 rounded-3xl bg-cream p-5 shadow-sm elevation-2">
            <View className="flex-row items-center justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-2xl font-extrabold text-ink">
                  {recipe.title}
                </Text>
                <View className="mt-3 flex-row flex-wrap gap-2">
                  {[
                    recipe.estimatedTimeText,
                    recipe.servingsText,
                    recipe.difficulty,
                  ].map((tag) => (
                    <View
                      key={tag}
                      className="rounded-full bg-surface px-3 py-1 shadow-sm elevation-1"
                    >
                      <Text className="text-xs font-semibold text-ink">
                        {tag}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
              <DrinkIcon iconKey={recipe.iconKey} size={74} />
            </View>
          </View>

          {/* 酒类固定风险提示 */}
          {recipe.category === 'alcohol' ? <AlcoholWarningBanner /> : null}

          {/* 续做进度提示 */}
          {hasSavedProgress && brewingProgress ? (
            <View className="mx-5 mt-3 flex-row items-center justify-between rounded-2xl bg-brand-soft px-4 py-3">
              <Text className="text-xs font-semibold text-brand">
                上次做到第 {brewingProgress.currentStepIndex + 1} 步，可点击“开始做吧”继续
              </Text>
            </View>
          ) : null}

          <View className="px-5">
            {/* 原料及工具 + 双轨计量切换 */}
            <IngredientMeasurementSection
              ingredients={recipe.ingredients}
              tools={recipe.tools}
              mode={mode}
              checkedToolIds={checkedTools}
              onToggleTool={(tid) =>
                setCheckedTools((prev) =>
                  prev.includes(tid) ? prev.filter((x) => x !== tid) : [...prev, tid]
                )
              }
              onChangeMode={setMode}
            />

            {/* 步骤预览 */}
            <View className="mt-6 rounded-3xl border border-black/5 bg-surface p-5 shadow-sm elevation-2">
              <Text className="mb-4 text-base font-bold text-ink">步骤</Text>
              {recipe.steps.map((step, index) => (
                <View
                  key={step.id}
                  className={`flex-row items-start ${
                    index === recipe.steps.length - 1 ? '' : 'mb-3.5'
                  }`}
                >
                  <View
                    className={`mt-0.5 h-6 w-6 items-center justify-center rounded-full ${
                      index === 0 ? 'bg-ink' : 'bg-muted-bg'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        index === 0 ? 'text-white' : 'text-ink-muted'
                      }`}
                    >
                      {step.order}
                    </Text>
                  </View>
                  <View className="ml-3 flex-1">
                    <Text className="text-sm leading-5 text-ink">
                      {step.instruction}
                    </Text>
                    {step.timerSeconds ? (
                      <Text className="mt-1 text-xs text-brand">
                        建议计时：
                        {step.timerSeconds >= 3600
                          ? `${Math.round(step.timerSeconds / 3600)} 小时`
                          : step.timerSeconds >= 60
                          ? `${Math.round(step.timerSeconds / 60)} 分钟`
                          : `${step.timerSeconds} 秒`}
                      </Text>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>

            {/* 晒单评价区（F-012） */}
            <View className="mt-6 rounded-3xl border border-black/5 bg-surface p-5 shadow-sm elevation-2">
              <Text className="mb-3 text-base font-bold text-ink">
                晒单区（{showcaseRecords.length}）
              </Text>
              {showcaseRecords.length === 0 ? (
                <Text className="text-xs leading-5 text-ink-muted">
                  还没有人公开晒单，完成制作后选择“公开”即可在这里留下第一条记录。
                </Text>
              ) : (
                showcaseRecords.map((rec) => (
                  <View
                    key={rec.id}
                    className="mb-3 rounded-2xl bg-canvas p-3.5 last:mb-0"
                  >
                    <View className="flex-row items-center justify-between">
                      <Text className="text-xs font-bold text-ink">
                        {rec.authorNickname}
                      </Text>
                      <Text className="text-[11px] text-ink-muted">
                        {new Date(rec.finishedAt).toLocaleDateString('zh-CN')}
                      </Text>
                    </View>
                    <Text className="mt-1.5 text-xs leading-5 text-ink-muted">
                      {rec.moodText}
                    </Text>
                  </View>
                ))
              )}
            </View>
          </View>
        </ScrollView>

        {/* 底部主操作区 */}
        <View className="border-t border-black/5 bg-canvas px-5 pb-4 pt-3">
          <Pressable
            onPress={handleStartPress}
            disabled={recipe.steps.length === 0}
            className={`min-h-[52px] items-center justify-center rounded-full px-6 py-3.5 shadow-md elevation-4 active:opacity-70 ${
              recipe.steps.length === 0 ? 'bg-muted-bg' : 'bg-brand'
            }`}
          >
            <Text className="text-base font-bold text-white">
              {recipe.steps.length === 0 ? '该配方尚不可制作' : '开始做吧'}
            </Text>
          </Pressable>
          <Pressable
            onPress={handleBack}
            className="mt-1 min-h-[44px] items-center justify-center active:opacity-70"
          >
            <Text className="text-sm text-ink-muted">等会儿再说</Text>
          </Pressable>
        </View>
      </View>

      <AlcoholAgeGateModal
        visible={ageGateVisible}
        onConfirmAdult={async () => {
          setAgeGateVisible(false);
          await confirmAdult();
          void proceedToBrew(false);
        }}
        onCancel={() => setAgeGateVisible(false)}
      />

      <ConfirmModal
        visible={resumeModalVisible}
        title="发现上次未完成的进度"
        message={`上次制作「${recipe.title}」停在第 ${(brewingProgress?.currentStepIndex ?? 0) + 1} 步，是否继续制作？`}
        confirmText="继续制作"
        cancelText="重新开始"
        onConfirm={() => {
          setResumeModalVisible(false);
          void proceedToBrew(true);
        }}
        onCancel={() => {
          setResumeModalVisible(false);
          void proceedToBrew(false);
        }}
      />
    </PhoneFrame>
  );
}
