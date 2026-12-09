import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { ConfirmModal } from '@/components/ConfirmModal';
import { PhoneFrame } from '@/components/PhoneFrame';
import { useUserStore } from '@/stores/useUserStore';
import type { DrinkCategory } from '@/types/models';

const AGE_OPTIONS = ['未满 18 岁', '18–19', '20–25', '26–30', '30 岁以上'];
const FLAVOR_OPTIONS = ['偏甜', '偏酸', '偏苦', '奶香', '果香', '清爽'];
const CATEGORY_OPTIONS: Array<{ key: DrinkCategory; label: string }> = [
  { key: 'coffee', label: '咖啡' },
  { key: 'alcohol', label: '酒' },
];

/**
 * P3 偏好引导页（对应 YinShi (1).pdf 第 3 页，SRS F-001）
 */
export default function OnboardingScreen() {
  const [ageRange, setAgeRange] = useState<string>('');
  const [agePickerVisible, setAgePickerVisible] = useState(false);
  const [flavors, setFlavors] = useState<string[]>(['偏甜', '偏苦']);
  const [categories, setCategories] = useState<DrinkCategory[]>(['coffee', 'alcohol']);
  const [minorNoticeVisible, setMinorNoticeVisible] = useState(false);

  const updateProfile = useUserStore((s) => s.updateProfile);
  const markOnboardingDone = useUserStore((s) => s.markOnboardingDone);

  const isMinor = ageRange === '未满 18 岁';

  const toggleFlavor = (item: string) => {
    setFlavors((prev) =>
      prev.includes(item) ? prev.filter((f) => f !== item) : [...prev, item]
    );
  };

  const toggleCategory = (key: DrinkCategory) => {
    if (key === 'alcohol' && isMinor) {
      setMinorNoticeVisible(true);
      return;
    }
    setCategories((prev) =>
      prev.includes(key) ? prev.filter((c) => c !== key) : [...prev, key]
    );
  };

  const handleSelectAge = (selected: string) => {
    setAgeRange(selected);
    setAgePickerVisible(false);
    if (selected === '未满 18 岁') {
      setCategories((prev) => prev.filter((c) => c !== 'alcohol'));
    }
  };

  const handleComplete = async () => {
    const adultConfirmed = Boolean(ageRange) && ageRange !== '未满 18 岁';
    try {
      await updateProfile({
        ageRange: ageRange || '未填写',
        isAdultConfirmed: adultConfirmed,
        flavorPreferences: flavors,
        categoryPreferences: categories.length > 0 ? categories : ['coffee'],
        hasCompletedOnboarding: true,
      });
    } catch {
      // 游客离线状态下仍允许进入首页
    }
    await markOnboardingDone();
    router.replace('/(tabs)/home');
  };

  const handleSkip = async () => {
    await markOnboardingDone();
    router.replace('/(tabs)/home');
  };

  return (
    <PhoneFrame>
      <View className="flex-1 bg-canvas">
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}
          showsVerticalScrollIndicator={false}
          className="px-6 pt-4"
        >
          {/* 顶部导航 */}
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center">
              <Pressable
                onPress={() => {
                  if (router.canGoBack()) router.back();
                  else void handleSkip();
                }}
                accessibilityLabel="返回"
                className="min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl bg-muted-bg active:opacity-70"
              >
                <Ionicons name="chevron-back" size={22} color="#1F1A17" />
              </Pressable>
              <Text className="ml-4 text-2xl font-bold text-ink">告诉我们您的偏好</Text>
            </View>
            <Pressable
              onPress={() => void handleSkip()}
              className="min-h-[44px] justify-center px-2 active:opacity-70"
            >
              <Text className="text-sm text-ink-muted">跳过</Text>
            </Pressable>
          </View>

          {/* 年龄 */}
          <View className="mt-10">
            <Text className="mb-3 text-base font-bold text-ink">年龄</Text>
            <Pressable
              onPress={() => setAgePickerVisible(true)}
              className="min-h-[52px] flex-row items-center justify-between rounded-2xl border border-black/5 bg-muted-bg/75 px-4 py-3.5 active:opacity-70"
            >
              <Text
                className={`text-base ${
                  ageRange ? 'font-medium text-ink' : 'text-ink-muted'
                }`}
              >
                {ageRange || '选择年龄段'}
              </Text>
              <Ionicons name="chevron-forward" size={18} color="#1F1A17" />
            </Pressable>
          </View>

          {/* 口味偏好 */}
          <View className="mt-10">
            <Text className="mb-3.5 text-base font-bold text-ink">口味偏好（可多选）</Text>
            <View className="flex-row flex-wrap gap-3">
              {FLAVOR_OPTIONS.map((item) => {
                const selected = flavors.includes(item);
                return (
                  <Pressable
                    key={item}
                    onPress={() => toggleFlavor(item)}
                    className={`min-h-[44px] min-w-[82px] items-center justify-center rounded-2xl border px-5 py-2.5 active:opacity-70 ${
                      selected
                        ? 'border-brand bg-brand-soft'
                        : 'border-black/5 bg-muted-bg/75'
                    }`}
                  >
                    <Text
                      className={`text-sm font-semibold ${
                        selected ? 'text-brand' : 'text-ink-muted'
                      }`}
                    >
                      {item}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* 偏好品类 */}
          <View className="mt-10">
            <Text className="mb-3.5 text-base font-bold text-ink">偏好品类（可多选）</Text>
            <View className="flex-row flex-wrap gap-3">
              {CATEGORY_OPTIONS.map((item) => {
                const selected = categories.includes(item.key);
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => toggleCategory(item.key)}
                    className={`min-h-[44px] min-w-[96px] items-center justify-center rounded-2xl border px-6 py-2.5 active:opacity-70 ${
                      selected
                        ? 'border-brand bg-brand-soft'
                        : 'border-black/5 bg-muted-bg/75'
                    }`}
                  >
                    <Text
                      className={`text-sm font-semibold ${
                        selected ? 'text-brand' : 'text-ink-muted'
                      }`}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </ScrollView>

        {/* 底部完成主按钮 */}
        <View className="px-6 pb-8 pt-3">
          <Pressable
            onPress={() => void handleComplete()}
            className="min-h-[52px] items-center justify-center rounded-full bg-brand px-6 py-3.5 shadow-md elevation-4 active:opacity-70"
          >
            <Text className="text-base font-bold tracking-[6px] text-white">完 成</Text>
          </Pressable>
        </View>
      </View>

      {/* 年龄段选择弹窗 */}
      <Modal
        visible={agePickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAgePickerVisible(false)}
      >
        <View className="flex-1 items-center justify-center bg-black/45 px-6">
          <View className="w-full max-w-[340px] rounded-3xl bg-surface p-5 shadow-lg elevation-6">
            <Text className="mb-3 text-lg font-bold text-ink">选择年龄段</Text>
            {AGE_OPTIONS.map((opt) => {
              const active = ageRange === opt;
              return (
                <Pressable
                  key={opt}
                  onPress={() => handleSelectAge(opt)}
                  className={`mb-2 min-h-[44px] flex-row items-center justify-between rounded-2xl px-4 py-3 active:opacity-70 ${
                    active ? 'bg-brand-soft' : 'bg-muted-bg/60'
                  }`}
                >
                  <Text
                    className={`text-sm font-medium ${
                      active ? 'text-brand' : 'text-ink'
                    }`}
                  >
                    {opt}
                  </Text>
                  {active ? (
                    <Ionicons name="checkmark" size={18} color="#E44214" />
                  ) : null}
                </Pressable>
              );
            })}
            <Pressable
              onPress={() => setAgePickerVisible(false)}
              className="mt-2 min-h-[44px] items-center justify-center rounded-full bg-muted-bg py-3 active:opacity-70"
            >
              <Text className="text-sm font-semibold text-ink">取消</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <ConfirmModal
        visible={minorNoticeVisible}
        title="未成年人保护提示"
        message="未满 18 周岁不可订阅或制作含酒精饮品，系统将为您专注推荐咖啡与无酒精饮品。"
        confirmText="我知道了"
        hideCancel
        onConfirm={() => setMinorNoticeVisible(false)}
        onCancel={() => setMinorNoticeVisible(false)}
      />
    </PhoneFrame>
  );
}
