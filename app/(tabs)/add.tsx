import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { recipeApi } from '@/api/modules/recipe';
import { ConfirmModal } from '@/components/ConfirmModal';
import { PhoneFrame } from '@/components/PhoneFrame';
import { UgcIngredientsEditor } from '@/components/business/UgcIngredientsEditor';
import { UgcStepsEditor } from '@/components/business/UgcStepsEditor';
import { validateUgcRecipe } from '@/domain/validator';
import { ALCOHOL_SUBCATEGORIES, COFFEE_SUBCATEGORIES } from '@/mock/seed';
import { useAuthStore } from '@/stores/useAuthStore';
import type { DrinkCategory, SubCategory, UgcRecipeDraft } from '@/types/models';

const createInitialDraft = (): UgcRecipeDraft => ({
  title: '',
  category: 'coffee',
  subCategory: 'latte',
  ingredients: [
    { name: '', standardAmount: '', standardUnit: 'ml', householdMeasure: '' },
  ],
  tools: [],
  steps: [
    {
      shortTitle: '步骤 1',
      instruction: '',
      timerKind: 'active',
      timerMinutes: 0,
      timerSeconds: 30,
    },
  ],
  visibility: 'public',
});

/**
 * P-08 添加配方页（对应 YinShi (1).pdf 第 6 屏，SRS F-009）
 * 严格复用 UgcIngredientsEditor、UgcStepsEditor 与 domain/validator.ts。
 */
export default function AddRecipeScreen() {
  const user = useAuthStore((s) => s.user);
  const setPendingAction = useAuthStore((s) => s.setPendingAction);

  const [draft, setDraft] = useState<UgcRecipeDraft>(createInitialDraft);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [catPickerVisible, setCatPickerVisible] = useState(false);
  const [discardModalVisible, setDiscardModalVisible] = useState(false);
  const [noticeModal, setNoticeModal] = useState<{
    visible: boolean;
    title: string;
    message: string;
  }>({ visible: false, title: '', message: '' });

  const subList =
    draft.category === 'alcohol' ? ALCOHOL_SUBCATEGORIES : COFFEE_SUBCATEGORIES;
  const subLabel =
    subList.find((s) => s.key === draft.subCategory)?.label ?? '拿铁';

  const handleSelectCategory = (cat: DrinkCategory, sub: SubCategory) => {
    setDraft((prev) => ({ ...prev, category: cat, subCategory: sub }));
    setCatPickerVisible(false);
  };

  const handleSave = async () => {
    if (Platform.OS !== 'web') Keyboard.dismiss();
    const validation = validateUgcRecipe(draft);
    setErrors(validation.errors);
    if (!validation.valid) {
      setNoticeModal({
        visible: true,
        title: '请完善必填项',
        message: validation.firstErrorMessage ?? '请检查配方名称、标准用量和步骤',
      });
      return;
    }

    if (!user) {
      setPendingAction({ type: 'create_recipe', redirectTo: '/(tabs)/add' });
      router.push('/login');
      return;
    }

    setSubmitting(true);
    try {
      const cat = draft.category ?? 'coffee';
      const sub = draft.subCategory ?? 'latte';
      const created = await recipeApi.create({
        title: draft.title.trim(),
        category: cat,
        subCategory: sub,
        iconKey: sub,
        estimatedTimeText: '5 分钟',
        servingsText: '1 人份',
        difficulty: '入门',
        authorId: user.id,
        visibility: draft.visibility,
        ingredients: draft.ingredients.map((ing, idx) => ({
          id: `ing-ugc-${idx}-${Date.now()}`,
          name: ing.name.trim(),
          standardAmount: Number(ing.standardAmount),
          standardUnit: ing.standardUnit,
          householdMeasure: ing.householdMeasure.trim() || undefined,
          order: idx + 1,
        })),
        tools: [],
        steps: draft.steps.map((s, idx) => {
          const totalSec = s.timerMinutes * 60 + s.timerSeconds;
          return {
            id: `step-ugc-${idx}-${Date.now()}`,
            order: idx + 1,
            shortTitle: s.shortTitle || `步骤 ${idx + 1}`,
            instruction: s.instruction.trim(),
            timerKind: totalSec >= 10 ? s.timerKind ?? 'active' : undefined,
            timerSeconds: totalSec >= 10 ? totalSec : undefined,
          };
        }),
        tags: [subLabel],
      });
      setDraft(createInitialDraft());
      setErrors({});
      router.push(`/recipe/${created.id}` as never);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PhoneFrame edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1 bg-canvas"
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 36 }}
          className="px-5 pt-3"
        >
          <Pressable
            onPress={() => {
              if (Platform.OS !== 'web') Keyboard.dismiss();
            }}
          >
            {/* 页首 */}
            <View className="flex-row items-center">
              <Pressable
                onPress={() => setDiscardModalVisible(true)}
                accessibilityLabel="返回"
                className="min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl bg-muted-bg active:opacity-70"
              >
                <Ionicons name="chevron-back" size={22} color="#1F1A17" />
              </Pressable>
              <Text className="ml-4 text-2xl font-extrabold text-ink">
                添加配方
              </Text>
            </View>

            {/* 名称 */}
            <Text className="mt-6 mb-2.5 text-base font-extrabold text-ink">
              名称
            </Text>
            <View className="min-h-[50px] justify-center rounded-2xl border border-black/5 bg-muted-bg/75 px-4 py-2">
              <TextInput
                value={draft.title}
                onChangeText={(t) =>
                  setDraft((prev) => ({ ...prev, title: t.slice(0, 30) }))
                }
                placeholder="例如：桂花拿铁"
                placeholderTextColor="#9A918A"
                className="py-1.5 text-base text-ink"
              />
            </View>
            {errors.title ? (
              <Text className="mt-1.5 text-xs text-red-600">{errors.title}</Text>
            ) : null}

            {/* 分类选择 */}
            <Pressable
              onPress={() => setCatPickerVisible(true)}
              className="mt-4 min-h-[52px] flex-row items-center justify-between rounded-2xl border border-black/5 bg-muted-bg/75 px-4 py-3 active:opacity-70"
            >
              <Text className="text-sm font-bold text-ink">分类</Text>
              <View className="flex-row items-center">
                <Text className="mr-1.5 text-sm font-semibold text-ink">
                  {draft.category === 'alcohol' ? '酒' : '咖啡'} · {subLabel}
                </Text>
                <Ionicons name="chevron-forward" size={18} color="#1F1A17" />
              </View>
            </Pressable>

            {/* 动态原料编辑器 */}
            <UgcIngredientsEditor
              ingredients={draft.ingredients}
              errors={errors}
              onChange={(next) =>
                setDraft((prev) => ({ ...prev, ingredients: next }))
              }
            />

            {/* 动态步骤编辑器 */}
            <UgcStepsEditor
              steps={draft.steps}
              errors={errors}
              onChange={(next) =>
                setDraft((prev) => ({ ...prev, steps: next }))
              }
            />

            {/* 配方权限 */}
            <Text className="mt-6 mb-3 text-base font-extrabold text-ink">
              配方权限
            </Text>
            <View className="flex-row gap-3">
              {(
                [
                  { key: 'public' as const, label: '公开配方' },
                  { key: 'private' as const, label: '仅自己可见' },
                ]
              ).map((opt) => {
                const active = draft.visibility === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() =>
                      setDraft((prev) => ({ ...prev, visibility: opt.key }))
                    }
                    className={`flex-1 min-h-[48px] items-center justify-center rounded-2xl border py-3 active:opacity-70 ${
                      active
                        ? 'border-brand bg-brand-soft'
                        : 'border-black/5 bg-muted-bg/75'
                    }`}
                  >
                    <Text
                      className={`text-sm font-bold ${
                        active ? 'text-brand' : 'text-ink-muted'
                      }`}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text className="mt-3 text-xs leading-5 text-ink-muted">
              提交即表示确认配方内容真实可执行，您需对自己上传的原创配方内容负责；公开配方经审核通过后进入发现与搜索。
            </Text>

            {/* 底部按钮 */}
            <Pressable
              onPress={() => void handleSave()}
              disabled={submitting}
              className="mt-6 min-h-[52px] items-center justify-center rounded-full bg-brand px-6 py-3.5 shadow-md elevation-4 active:opacity-70"
            >
              <Text className="text-base font-bold text-white">
                {submitting ? '保存中...' : '保存配方'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setDiscardModalVisible(true)}
              className="mt-3 min-h-[48px] items-center justify-center rounded-full bg-muted-bg px-6 py-3 active:opacity-70"
            >
              <Text className="text-sm font-bold text-ink">取消</Text>
            </Pressable>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* 分类选择弹窗 */}
      <Modal
        visible={catPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCatPickerVisible(false)}
      >
        <View className="flex-1 items-center justify-center bg-black/45 px-6">
          <View className="w-full max-w-[350px] rounded-3xl bg-surface p-5 shadow-lg elevation-6">
            <Text className="mb-3 text-lg font-bold text-ink">选择分类</Text>
            <Text className="mb-2 text-xs font-bold text-ink-muted">咖啡</Text>
            <View className="mb-4 flex-row flex-wrap gap-2">
              {COFFEE_SUBCATEGORIES.map((s) => (
                <Pressable
                  key={s.key}
                  onPress={() => handleSelectCategory('coffee', s.key)}
                  className={`min-h-[38px] items-center justify-center rounded-xl px-3.5 py-2 active:opacity-70 ${
                    draft.subCategory === s.key ? 'bg-brand' : 'bg-muted-bg'
                  }`}
                >
                  <Text
                    className={`text-xs font-semibold ${
                      draft.subCategory === s.key ? 'text-white' : 'text-ink'
                    }`}
                  >
                    {s.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text className="mb-2 text-xs font-bold text-ink-muted">酒</Text>
            <View className="mb-4 flex-row flex-wrap gap-2">
              {ALCOHOL_SUBCATEGORIES.map((s) => (
                <Pressable
                  key={s.key}
                  onPress={() => handleSelectCategory('alcohol', s.key)}
                  className={`min-h-[38px] items-center justify-center rounded-xl px-3.5 py-2 active:opacity-70 ${
                    draft.subCategory === s.key ? 'bg-brand' : 'bg-muted-bg'
                  }`}
                >
                  <Text
                    className={`text-xs font-semibold ${
                      draft.subCategory === s.key ? 'text-white' : 'text-ink'
                    }`}
                  >
                    {s.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Pressable
              onPress={() => setCatPickerVisible(false)}
              className="min-h-[44px] items-center justify-center rounded-full bg-muted-bg py-3 active:opacity-70"
            >
              <Text className="text-sm font-semibold text-ink">关闭</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <ConfirmModal
        visible={discardModalVisible}
        title="放弃当前编辑？"
        message="取消后本次未保存的配方内容将被清空，不会留下半成品数据。"
        confirmText="确认放弃"
        cancelText="继续填写"
        destructive
        onConfirm={() => {
          setDiscardModalVisible(false);
          setDraft(createInitialDraft());
          setErrors({});
          router.replace('/(tabs)/home');
        }}
        onCancel={() => setDiscardModalVisible(false)}
      />

      <ConfirmModal
        visible={noticeModal.visible}
        title={noticeModal.title}
        message={noticeModal.message}
        confirmText="去修改"
        hideCancel
        onConfirm={() => setNoticeModal({ visible: false, title: '', message: '' })}
        onCancel={() => setNoticeModal({ visible: false, title: '', message: '' })}
      />
    </PhoneFrame>
  );
}
