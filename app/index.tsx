import { router } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { Pressable, Text, View } from 'react-native';
import { DrinkIcon } from '@/components/DrinkIcon';
import { PhoneFrame } from '@/components/PhoneFrame';

/**
 * P-00 启动页（对应 YinShi (1).pdf 第 1 屏，003 V1.0 DQ-07：固定 1 秒过渡直达首页，点击可提前进入）
 */
export default function SplashScreen() {
  const navigatedRef = useRef(false);

  const navigateHome = () => {
    if (navigatedRef.current) return;
    navigatedRef.current = true;
    router.replace('/(tabs)/home');
  };

  useEffect(() => {
    const timer = setTimeout(navigateHome, 1000);
    const fallback = setTimeout(navigateHome, 3000);
    return () => {
      clearTimeout(timer);
      clearTimeout(fallback);
    };
  }, []);

  return (
    <PhoneFrame>
      <Pressable
        onPress={navigateHome}
        className="flex-1 items-center justify-between bg-canvas px-8 py-12 active:opacity-95"
      >
        <View className="flex-1 items-center justify-center">
          <DrinkIcon iconKey="bean" size={120} />
          <Text className="mt-7 text-3xl font-extrabold tracking-[10px] text-ink">
            饮 时
          </Text>
        </View>

        <View className="items-center pb-6">
          <Text className="text-base tracking-wide text-ink-muted">
            动手调一杯，把时间留给自己
          </Text>
        </View>
      </Pressable>
    </PhoneFrame>
  );
}
