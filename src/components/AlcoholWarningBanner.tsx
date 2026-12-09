import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Text, View } from 'react-native';
import { ConfirmModal } from './ConfirmModal';

/**
 * 酒类内容固定风险提示条（SRS F-014 / NFR-S03）：不可关闭、不可被遮挡。
 */
export function AlcoholWarningBanner() {
  return (
    <View className="mx-5 my-2 flex-row items-center rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2.5">
      <Ionicons name="warning-outline" size={18} color="#B45309" />
      <Text className="ml-2 flex-1 text-xs font-medium leading-4 text-amber-900">
        未成年人禁止饮酒，请适量饮酒，饮酒后请勿驾车。
      </Text>
    </View>
  );
}

interface AlcoholAgeGateModalProps {
  visible: boolean;
  onConfirmAdult: () => void;
  onCancel: () => void;
}

/**
 * 酒类配方年龄确认拦截弹窗（SRS Q-011 / F-014）。
 */
export function AlcoholAgeGateModal({
  visible,
  onConfirmAdult,
  onCancel,
}: AlcoholAgeGateModalProps) {
  return (
    <ConfirmModal
      visible={visible}
      title="年龄确认提示"
      message="本配方含有酒精成分，仅限年满 18 周岁的成年人查看与制作。请确认您已年满 18 周岁。"
      confirmText="我已年满 18 岁"
      cancelText="暂不进入"
      onConfirm={onConfirmAdult}
      onCancel={onCancel}
    />
  );
}
