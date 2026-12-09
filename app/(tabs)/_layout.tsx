import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';

const TAB_META: Record<
  string,
  { label: string; icon: keyof typeof Ionicons.glyphMap }
> = {
  home: { label: '首页', icon: 'home-outline' },
  category: { label: '分类', icon: 'grid-outline' },
  add: { label: '添加', icon: 'add' },
  mine: { label: '我的', icon: 'person-outline' },
};

function CustomTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 10);

  return (
    <View
      className={
        Platform.OS === 'web'
          ? 'w-full items-center bg-muted-bg'
          : 'w-full bg-canvas'
      }
    >
      <View
        style={{ paddingBottom: bottomPad }}
        className="w-full max-w-[430px] flex-row items-center justify-around rounded-t-3xl border-t border-black/5 bg-surface px-4 pt-2.5 shadow-lg elevation-6"
      >
        {state.routes.map((route, index) => {
          const meta = TAB_META[route.name];
          if (!meta) return null;
          const isFocused = state.index === index;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: isFocused }}
              className={`min-h-[48px] min-w-[64px] items-center justify-center rounded-2xl px-3.5 py-2 active:opacity-70 ${
                isFocused ? 'bg-brand shadow-sm elevation-2' : 'bg-transparent'
              }`}
            >
              <Ionicons
                name={meta.icon}
                size={21}
                color={isFocused ? '#FFFFFF' : '#6E655F'}
              />
              <Text
                className={`mt-0.5 text-[11px] font-semibold ${
                  isFocused ? 'text-white' : 'text-ink-muted'
                }`}
              >
                {meta.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="home" options={{ title: '首页' }} />
      <Tabs.Screen name="category" options={{ title: '分类' }} />
      <Tabs.Screen name="add" options={{ title: '添加' }} />
      <Tabs.Screen name="mine" options={{ title: '我的' }} />
    </Tabs>
  );
}
