import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { DrinkIcon } from '@/components/DrinkIcon';
import {
  formatIngredientAmount,
  hasAnyHouseholdMeasure,
} from '@/domain/measurement';
import type { IngredientItem, MeasurementMode, ToolItem } from '@/types/models';

interface IngredientMeasurementSectionProps {
  ingredients: IngredientItem[];
  tools: ToolItem[];
  mode: MeasurementMode;
  checkedToolIds: string[];
  onToggleTool: (toolId: string) => void;
  onChangeMode: (next: MeasurementMode) => void;
}

/**
 * 配方详情页「原料及工具」与双轨计量切换区块（SRS F-005）
 */
export function IngredientMeasurementSection({
  ingredients,
  tools,
  mode,
  checkedToolIds,
  onToggleTool,
  onChangeMode,
}: IngredientMeasurementSectionProps) {
  const canUseHousehold = hasAnyHouseholdMeasure(ingredients);

  return (
    <View className="mt-6">
      <Text className="mb-3 text-base font-bold text-ink-muted">原料及工具</Text>

      {mode === 'household' ? (
        <Text className="mb-2.5 text-xs text-ink-muted">
          容器用量为近似参考，可根据口味微调；标准单位为基准配比。
        </Text>
      ) : null}

      <View className="rounded-3xl border border-black/5 bg-surface px-4 py-2 shadow-sm elevation-2">
        {ingredients.map((ing, idx) => {
          const formatted = formatIngredientAmount(ing, mode);
          const isLast = idx === ingredients.length - 1 && tools.length === 0;
          return (
            <View
              key={ing.id}
              className={`flex-row items-center justify-between py-3.5 ${
                isLast ? '' : 'border-b border-black/5'
              }`}
            >
              <View className="flex-1 flex-row items-center pr-3">
                <DrinkIcon iconKey={ing.iconKey ?? 'bean'} size={42} />
                <View className="ml-3 flex-1">
                  <Text className="text-base font-bold text-ink">{ing.name}</Text>
                  {ing.subtitle ? (
                    <Text className="mt-0.5 text-xs text-ink-muted">
                      {ing.subtitle}
                    </Text>
                  ) : null}
                  {formatted.missingHousehold ? (
                    <Text className="mt-0.5 text-[11px] text-amber-700">
                      暂未提供容器参考，可切回精准用量查看
                    </Text>
                  ) : null}
                </View>
              </View>
              <Text className="text-base font-extrabold text-ink">
                {formatted.text}
              </Text>
            </View>
          );
        })}

        {tools.map((tool, idx) => {
          const checked = checkedToolIds.includes(tool.id);
          const isLast = idx === tools.length - 1;
          return (
            <Pressable
              key={tool.id}
              onPress={() => onToggleTool(tool.id)}
              className={`min-h-[56px] flex-row items-center justify-between py-3.5 active:opacity-70 ${
                isLast ? '' : 'border-b border-black/5'
              }`}
            >
              <View className="flex-1 flex-row items-center pr-3">
                <DrinkIcon iconKey={tool.iconKey ?? 'jar'} size={42} />
                <View className="ml-3 flex-1">
                  <Text className="text-base font-bold text-ink">{tool.name}</Text>
                  {tool.subtitle ? (
                    <Text className="mt-0.5 text-xs text-ink-muted">
                      {tool.subtitle}
                    </Text>
                  ) : null}
                </View>
              </View>
              <View className="flex-row items-center">
                <Text className="mr-2 text-xs text-ink-muted">
                  {checked ? '已备好' : '1 个'}
                </Text>
                <Ionicons
                  name={checked ? 'checkmark-circle' : 'ellipse-outline'}
                  size={20}
                  color={checked ? '#16A34A' : '#B5ACA4'}
                />
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* 双轨计量切换按钮 */}
      <View className="mt-4 flex-row gap-3">
        <Pressable
          onPress={() => onChangeMode('standard')}
          className={`flex-1 min-h-[48px] items-center justify-center rounded-2xl py-3 active:opacity-70 ${
            mode === 'standard'
              ? 'bg-brand shadow-sm elevation-2'
              : 'bg-muted-bg/85'
          }`}
        >
          <Text
            className={`text-sm font-bold ${
              mode === 'standard' ? 'text-white' : 'text-ink-muted'
            }`}
          >
            精准用量
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            if (canUseHousehold) onChangeMode('household');
          }}
          disabled={!canUseHousehold}
          className={`flex-1 min-h-[48px] items-center justify-center rounded-2xl py-3 active:opacity-70 ${
            !canUseHousehold
              ? 'bg-muted-bg/50 opacity-50'
              : mode === 'household'
              ? 'bg-brand shadow-sm elevation-2'
              : 'bg-muted-bg/85'
          }`}
        >
          <Text
            className={`text-sm font-bold ${
              mode === 'household' && canUseHousehold
                ? 'text-white'
                : 'text-ink-muted'
            }`}
          >
            容量参考
          </Text>
        </Pressable>
      </View>

      {mode === 'household' ? (
        <Text className="mt-2.5 text-xs text-ink-muted">
          换成勺子是估算值，只作参考，不追求绝对准。
        </Text>
      ) : !canUseHousehold ? (
        <Text className="mt-2.5 text-xs text-ink-muted">
          该配方暂未提供容器参考用量，请按精准用量（ml/g）制作。
        </Text>
      ) : null}
    </View>
  );
}
