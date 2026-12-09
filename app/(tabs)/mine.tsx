import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { DrinkIcon } from '@/components/DrinkIcon';
import { PhoneFrame } from '@/components/PhoneFrame';
import { useAuthStore } from '@/stores/useAuthStore';

const MENU_ITEMS: Array<{
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  route: string;
}> = [
  { label: '制作日记', icon: 'book-outline', route: '/diary' },
  { label: '我的收藏', icon: 'star-outline', route: '/favorites' },
  { label: '个人资料', icon: 'person-outline', route: '/profile' },
  { label: '我创建的配方', icon: 'document-text-outline', route: '/my-recipes' },
];

/**
 * P-07 我的页（对应 YinShi (1).pdf 第 7 屏，003 V1.0 3.7 节）
 */
export default function MineScreen() {
  const user = useAuthStore((s) => s.user);
  const setPendingAction = useAuthStore((s) => s.setPendingAction);

  const handleOpenMenu = (route: string) => {
    if (!user && route === '/profile') {
      setPendingAction({ type: 'edit_profile', redirectTo: '/profile' });
      router.push('/login');
      return;
    }
    router.push(route as never);
  };

  return (
    <PhoneFrame edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
        className="flex-1 bg-canvas px-5 pt-6"
      >
        {/* 账户头 */}
        <Pressable
          onPress={() => {
            if (!user) router.push('/login');
            else router.push('/profile' as never);
          }}
          className="flex-row items-center py-2 active:opacity-75"
        >
          <DrinkIcon iconKey={user?.avatarKey ?? 'bean'} size={78} />
          <View className="ml-4 flex-1">
            <Text className="text-2xl font-extrabold text-ink">
              {user ? user.nickname : '点击登录 / 注册'}
            </Text>
            <Text className="mt-1.5 text-sm text-ink-muted">
              {user
                ? `${user.displayId} · 已坚持制作 ${user.streakDays} 天`
                : '登录后同步你的制作日记、收藏与原创配方'}
            </Text>
          </View>
        </Pressable>

        {/* 四个核心入口 */}
        <View className="mt-8 rounded-3xl border border-black/5 bg-surface px-4 py-1 shadow-sm elevation-2">
          {MENU_ITEMS.map((item, idx) => (
            <Pressable
              key={item.route}
              onPress={() => handleOpenMenu(item.route)}
              className={`min-h-[64px] flex-row items-center justify-between py-4 active:opacity-70 ${
                idx === MENU_ITEMS.length - 1 ? '' : 'border-b border-black/5'
              }`}
            >
              <View className="flex-row items-center">
                <View className="h-10 w-10 items-center justify-center rounded-2xl bg-muted-bg/75">
                  <Ionicons name={item.icon} size={20} color="#1F1A17" />
                </View>
                <Text className="ml-3.5 text-base font-bold text-ink">
                  {item.label}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#9A918A" />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </PhoneFrame>
  );
}
