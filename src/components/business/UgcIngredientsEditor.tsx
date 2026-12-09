import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { MAX_INGREDIENTS } from '@/domain/validator';
import type { UgcRecipeDraft } from '@/types/models';

type DraftIngredient = UgcRecipeDraft['ingredients'][number];

interface UgcIngredientsEditorProps {
  ingredients: DraftIngredient[];
  errors: Record<string, string>;
  onChange: (next: DraftIngredient[]) => void;
}

/**
 * P-08 动态原料清单编辑器（标准基准用量 ml/g 必填，容量参考选填）
 */
export function UgcIngredientsEditor({
  ingredients,
  errors,
  onChange,
}: UgcIngredientsEditorProps) {
  const canAdd = ingredients.length < MAX_INGREDIENTS;

  const updateRow = (index: number, patch: Partial<DraftIngredient>) => {
    const next = ingredients.map((item, i) =>
      i === index ? { ...item, ...patch } : item
    );
    onChange(next);
  };

  const addRow = () => {
    if (!canAdd) return;
    onChange([
      ...ingredients,
      { name: '', standardAmount: '', standardUnit: 'ml', householdMeasure: '' },
    ]);
  };

  const removeRow = (index: number) => {
    if (ingredients.length <= 1) return;
    onChange(ingredients.filter((_, i) => i !== index));
  };

  return (
    <View className="mt-6">
      <View className="mb-3 flex-row items-center justify-between">
        <Text className="text-base font-extrabold text-ink">原料清单</Text>
        <Text className="text-xs text-ink-muted">
          {ingredients.length}/{MAX_INGREDIENTS} · 标准用量必填
        </Text>
      </View>

      {ingredients.map((item, idx) => {
        const nameErr = errors[`ingredient_${idx}_name`];
        const amtErr = errors[`ingredient_${idx}_amount`];
        return (
          <View
            key={`ing-row-${idx}`}
            className="mb-3 rounded-3xl border border-black/5 bg-muted-bg/70 p-4"
          >
            <View className="flex-row items-center justify-between">
              <TextInput
                value={item.name}
                onChangeText={(t) => updateRow(idx, { name: t })}
                placeholder="原料名称，例如：浓缩咖啡"
                placeholderTextColor="#9A918A"
                className="flex-1 py-1.5 text-sm font-medium text-ink"
              />
              {ingredients.length > 1 ? (
                <Pressable
                  onPress={() => removeRow(idx)}
                  accessibilityLabel="删除该原料"
                  className="ml-2 min-h-[36px] min-w-[36px] items-center justify-center active:opacity-70"
                >
                  <Ionicons name="close-circle-outline" size={20} color="#6E655F" />
                </Pressable>
              ) : null}
            </View>
            {nameErr ? (
              <Text className="mt-1 text-xs text-red-600">{nameErr}</Text>
            ) : null}

            <View className="mt-2.5 flex-row gap-2.5">
              {/* 精准用量（必填） */}
              <View className="flex-1 rounded-2xl bg-surface px-3 py-2.5 shadow-sm elevation-1">
                <Text className="text-[11px] font-medium text-ink-muted">
                  精准用量 *
                </Text>
                <View className="mt-1 flex-row items-center">
                  <TextInput
                    value={item.standardAmount}
                    onChangeText={(t) =>
                      updateRow(idx, { standardAmount: t.replace(/[^0-9.]/g, '') })
                    }
                    keyboardType="numeric"
                    placeholder="30"
                    placeholderTextColor="#B5ACA4"
                    className="flex-1 py-1 text-sm font-bold text-ink"
                  />
                  <Pressable
                    onPress={() =>
                      updateRow(idx, {
                        standardUnit: item.standardUnit === 'ml' ? 'g' : 'ml',
                      })
                    }
                    className="min-h-[32px] items-center justify-center rounded-lg bg-muted-bg px-2.5 py-1 active:opacity-70"
                  >
                    <Text className="text-xs font-bold text-ink">
                      {item.standardUnit}
                    </Text>
                  </Pressable>
                </View>
              </View>

              {/* 容量参考（选填） */}
              <View className="flex-1 rounded-2xl bg-surface px-3 py-2.5 shadow-sm elevation-1">
                <Text className="text-[11px] font-medium text-ink-muted">
                  容量参考（选填）
                </Text>
                <TextInput
                  value={item.householdMeasure}
                  onChangeText={(t) => updateRow(idx, { householdMeasure: t })}
                  placeholder="约 1 份浓缩"
                  placeholderTextColor="#B5ACA4"
                  className="mt-1 py-1 text-sm text-ink"
                />
              </View>
            </View>
            {amtErr ? (
              <Text className="mt-1.5 text-xs text-red-600">{amtErr}</Text>
            ) : null}
          </View>
        );
      })}

      <Pressable
        onPress={addRow}
        disabled={!canAdd}
        className={`min-h-[48px] flex-row items-center justify-center rounded-2xl border border-dashed py-3 active:opacity-70 ${
          canAdd
            ? 'border-brand/40 bg-surface'
            : 'border-black/10 bg-muted-bg/50 opacity-50'
        }`}
      >
        <Ionicons name="add" size={18} color="#E44214" />
        <Text className="ml-1 text-sm font-bold text-brand">
          {canAdd ? '添加原料' : `已达上限（${MAX_INGREDIENTS} 项）`}
        </Text>
      </Pressable>
    </View>
  );
}
