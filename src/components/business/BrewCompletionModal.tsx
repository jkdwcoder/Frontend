import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { DrinkIcon } from '@/components/DrinkIcon';
import type { IconKey } from '@/types/models';

interface BrewCompletionModalProps {
  visible: boolean;
  recipeTitle: string;
  iconKey: IconKey;
  elapsedMinutes: number;
  onRecord: () => void;
  onSkip: () => void;
}

/**
 * 制作完成收束弹窗（SRS F-006-05 / F-008）
 */
export function BrewCompletionModal({
  visible,
  recipeTitle,
  iconKey,
  elapsedMinutes,
  onRecord,
  onSkip,
}: BrewCompletionModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onSkip}>
      <View className="flex-1 items-center justify-center bg-black/45 px-6">
        <View className="w-full max-w-[340px] items-center rounded-3xl bg-surface p-6 shadow-lg elevation-6">
          <DrinkIcon iconKey={iconKey} size={76} />
          <Text className="mt-4 text-xl font-extrabold text-ink">制作完成！</Text>
          <Text className="mt-2 text-center text-sm leading-6 text-ink-muted">
            已完成「{recipeTitle}」，本次制作约 {Math.max(1, elapsedMinutes)} 分钟。
            拍张照、写两句此刻的心情留作纪念吧。
          </Text>

          <Pressable
            onPress={onRecord}
            className="mt-6 min-h-[48px] w-full items-center justify-center rounded-full bg-brand px-6 py-3 shadow-md elevation-4 active:opacity-70"
          >
            <Text className="text-base font-bold text-white">记录本次制作</Text>
          </Pressable>

          <Pressable
            onPress={onSkip}
            className="mt-2.5 min-h-[44px] w-full items-center justify-center rounded-full bg-muted-bg px-6 py-2.5 active:opacity-70"
          >
            <Text className="text-sm font-semibold text-ink-muted">跳过，返回首页</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
