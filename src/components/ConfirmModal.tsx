import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

interface ConfirmModalProps {
  visible: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
  hideCancel?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * 跨端确认弹窗（替代 Alert.alert，保证 iOS / Android / Web 行为一致），
 * 严格遵循双端阴影（shadow-lg + elevation-6）与 44x44 触控规范。
 */
export function ConfirmModal({
  visible,
  title,
  message,
  confirmText = '确定',
  cancelText = '取消',
  destructive = false,
  hideCancel = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View className="flex-1 items-center justify-center bg-black/45 px-6">
        <View className="w-full max-w-[340px] rounded-3xl bg-surface p-6 shadow-lg elevation-6">
          <Text className="text-lg font-bold text-ink">{title}</Text>
          <Text className="mt-2.5 text-sm leading-6 text-ink-muted">{message}</Text>

          <View className="mt-6 flex-row gap-3">
            {!hideCancel && (
              <Pressable
                onPress={onCancel}
                className="flex-1 min-h-[44px] items-center justify-center rounded-full bg-muted-bg px-4 py-3 active:opacity-70"
              >
                <Text className="text-sm font-semibold text-ink">{cancelText}</Text>
              </Pressable>
            )}
            <Pressable
              onPress={onConfirm}
              className={`flex-1 min-h-[44px] items-center justify-center rounded-full px-4 py-3 shadow-sm elevation-2 active:opacity-70 ${
                destructive ? 'bg-red-600' : 'bg-brand'
              }`}
            >
              <Text className="text-sm font-semibold text-white">{confirmText}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
