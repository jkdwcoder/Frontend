import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { MAX_STEPS } from '@/domain/validator';
import type { UgcRecipeDraft } from '@/types/models';

type DraftStep = UgcRecipeDraft['steps'][number];

interface UgcStepsEditorProps {
  steps: DraftStep[];
  errors: Record<string, string>;
  onChange: (next: DraftStep[]) => void;
}

/**
 * P-08 动态制作步骤与计时编辑器
 */
export function UgcStepsEditor({
  steps,
  errors,
  onChange,
}: UgcStepsEditorProps) {
  const canAdd = steps.length < MAX_STEPS;

  const updateStep = (index: number, patch: Partial<DraftStep>) => {
    const next = steps.map((s, i) => (i === index ? { ...s, ...patch } : s));
    onChange(next);
  };

  const adjustTime = (index: number, deltaSec: number) => {
    const target = steps[index];
    const currentTotal = target.timerMinutes * 60 + target.timerSeconds;
    const nextTotal = Math.max(0, Math.min(600, currentTotal + deltaSec));
    updateStep(index, {
      timerMinutes: Math.floor(nextTotal / 60),
      timerSeconds: nextTotal % 60,
      timerKind: nextTotal >= 10 ? 'active' : undefined,
    });
  };

  const addStep = () => {
    if (!canAdd) return;
    onChange([
      ...steps,
      {
        shortTitle: `步骤 ${steps.length + 1}`,
        instruction: '',
        timerKind: undefined,
        timerMinutes: 0,
        timerSeconds: 0,
      },
    ]);
  };

  const removeStep = (index: number) => {
    if (steps.length <= 1) return;
    onChange(steps.filter((_, i) => i !== index));
  };

  return (
    <View className="mt-6">
      <View className="mb-3 flex-row items-center justify-between">
        <Text className="text-base font-extrabold text-ink">制作步骤</Text>
        <Text className="text-xs text-ink-muted">
          {steps.length}/{MAX_STEPS} 步
        </Text>
      </View>

      {steps.map((step, idx) => {
        const insErr = errors[`step_${idx}_instruction`];
        const timerErr = errors[`step_${idx}_timer`];
        return (
          <View
            key={`step-row-${idx}`}
            className="mb-3 rounded-3xl border border-black/5 bg-muted-bg/70 p-4"
          >
            <View className="flex-row items-start">
              <View className="mt-1 h-6 w-6 items-center justify-center rounded-full bg-brand-soft">
                <Text className="text-xs font-extrabold text-brand">
                  {idx + 1}
                </Text>
              </View>
              <TextInput
                value={step.instruction}
                onChangeText={(t) => updateStep(idx, { instruction: t })}
                multiline
                placeholder="手动填写这一步的操作..."
                placeholderTextColor="#9A918A"
                className="ml-2.5 flex-1 py-1 text-sm leading-5 text-ink"
              />
              {steps.length > 1 ? (
                <Pressable
                  onPress={() => removeStep(idx)}
                  accessibilityLabel="删除该步骤"
                  className="ml-1 min-h-[36px] min-w-[36px] items-center justify-center active:opacity-70"
                >
                  <Ionicons name="close-circle-outline" size={20} color="#6E655F" />
                </Pressable>
              ) : null}
            </View>
            {insErr ? (
              <Text className="mt-1 text-xs text-red-600">{insErr}</Text>
            ) : null}

            {/* 本步计时调节（10s–600s 或 0 表示无计时） */}
            <View className="mt-3 flex-row items-center justify-between rounded-2xl bg-surface px-3.5 py-2.5 shadow-sm elevation-1">
              <Text className="text-xs font-semibold text-ink-muted">本步计时</Text>
              <View className="flex-row items-center gap-2">
                <Pressable
                  onPress={() => adjustTime(idx, -10)}
                  accessibilityLabel="减少10秒"
                  className="min-h-[36px] min-w-[36px] items-center justify-center rounded-xl bg-muted-bg active:opacity-70"
                >
                  <Ionicons name="remove" size={16} color="#1F1A17" />
                </Pressable>
                <Text className="min-w-[84px] text-center text-sm font-bold text-ink">
                  {step.timerMinutes} 分 {step.timerSeconds} 秒
                </Text>
                <Pressable
                  onPress={() => adjustTime(idx, 10)}
                  accessibilityLabel="增加10秒"
                  className="min-h-[36px] min-w-[36px] items-center justify-center rounded-xl bg-muted-bg active:opacity-70"
                >
                  <Ionicons name="add" size={16} color="#1F1A17" />
                </Pressable>
              </View>
            </View>
            {timerErr ? (
              <Text className="mt-1 text-xs text-red-600">{timerErr}</Text>
            ) : null}
          </View>
        );
      })}

      <Pressable
        onPress={addStep}
        disabled={!canAdd}
        className={`min-h-[48px] flex-row items-center justify-center rounded-2xl border border-dashed py-3 active:opacity-70 ${
          canAdd
            ? 'border-brand/40 bg-surface'
            : 'border-black/10 bg-muted-bg/50 opacity-50'
        }`}
      >
        <Ionicons name="add" size={18} color="#E44214" />
        <Text className="ml-1 text-sm font-bold text-brand">
          {canAdd ? '添加步骤' : `已达上限（${MAX_STEPS} 步）`}
        </Text>
      </Pressable>
    </View>
  );
}
