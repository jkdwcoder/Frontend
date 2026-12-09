import React from 'react';
import { Platform, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

interface PhoneFrameProps {
  children: React.ReactNode;
  edges?: Edge[];
  bgClassName?: string;
}

/**
 * 跨端安全区与移动端视口壳层：
 * - 真机（iOS/Android）：全屏展示并自动适配刘海屏与底部安全区；
 * - 桌面 Web 预览：居中限定在 430px 手机视口内，还原移动真机比例。
 */
export function PhoneFrame({
  children,
  edges = ['top', 'bottom'],
  bgClassName = 'bg-canvas',
}: PhoneFrameProps) {
  if (Platform.OS === 'web') {
    return (
      <View className="flex-1 items-center justify-center bg-muted-bg">
        <SafeAreaView
          edges={edges}
          className={`flex-1 w-full max-w-[430px] overflow-hidden ${bgClassName} shadow-md elevation-4`}
        >
          {children}
        </SafeAreaView>
      </View>
    );
  }

  return (
    <SafeAreaView edges={edges} className={`flex-1 ${bgClassName}`}>
      {children}
    </SafeAreaView>
  );
}
