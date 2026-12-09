import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ConfirmModal } from '@/components/ConfirmModal';
import { DrinkIcon } from '@/components/DrinkIcon';
import { PhoneFrame } from '@/components/PhoneFrame';
import { useAuthStore } from '@/stores/useAuthStore';
import { useUserStore } from '@/stores/useUserStore';
import type { IconKey } from '@/types/models';

const AGE_OPTIONS = ['未满 18 岁', '18–19', '20–25', '26–30', '30 岁以上'];
const AVATAR_KEYS: IconKey[] = ['bean', 'latte', 'flat_white', 'gin', 'mocha'];

/**
 * P-11 个人资料页（对应 YinShi (1).pdf 第 13 屏，003 V1.0 3.11 节）
 */
export default function ProfileScreen() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const requestDeletion = useAuthStore((s) => s.requestDeletion);
  const syncUser = useAuthStore((s) => s.syncUser);

  const profile = useUserStore((s) => s.profile);
  const updateProfile = useUserStore((s) => s.updateProfile);

  const [nickname, setNickname] = useState(user?.nickname ?? '咖啡豆仔');
  const [ageRange, setAgeRange] = useState(profile?.ageRange ?? '20–25');
  const [avatarIdx, setAvatarIdx] = useState(
    Math.max(0, AVATAR_KEYS.indexOf(user?.avatarKey ?? 'bean'))
  );
  const [ageModalVisible, setAgeModalVisible] = useState(false);
  const [logoutModalVisible, setLogoutModalVisible] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleCycleAvatar = () => {
    setAvatarIdx((i) => (i + 1) % AVATAR_KEYS.length);
  };

  const handleSave = async () => {
    if (Platform.OS !== 'web') Keyboard.dismiss();
    const trimmed = nickname.trim();
    if (trimmed.length < 2 || trimmed.length > 12) {
      setFeedback('昵称长度需为 2 至 12 个字符');
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      await updateProfile(
        {
          ageRange,
          isAdultConfirmed: ageRange !== '未满 18 岁',
        },
        trimmed
      );
      if (user) {
        await syncUser({
          ...user,
          nickname: trimmed,
          avatarKey: AVATAR_KEYS[avatarIdx],
        });
      }
      setFeedback('个人资料已保存');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmLogout = async () => {
    setLogoutModalVisible(false);
    await logout();
    router.replace('/(tabs)/mine');
  };

  const handleConfirmDeleteAccount = async () => {
    setDeleteModalVisible(false);
    await requestDeletion();
    await logout();
    router.replace('/(tabs)/home');
  };

  return (
    <PhoneFrame>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1 bg-canvas"
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 36 }}
          className="px-5 pt-3"
        >
          <Pressable
            onPress={() => {
              if (Platform.OS !== 'web') Keyboard.dismiss();
            }}
          >
            {/* 顶部导航 */}
            <View className="flex-row items-center">
              <Pressable
                onPress={() => {
                  if (router.canGoBack()) router.back();
                  else router.replace('/(tabs)/mine');
                }}
                accessibilityLabel="返回"
                className="min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl bg-muted-bg active:opacity-70"
              >
                <Ionicons name="chevron-back" size={22} color="#1F1A17" />
              </Pressable>
              <Text className="ml-4 text-2xl font-extrabold text-ink">
                个人资料
              </Text>
            </View>

            {/* 头像卡片 */}
            <Pressable
              onPress={handleCycleAvatar}
              className="mt-6 flex-row items-center rounded-3xl border border-black/5 bg-surface p-5 shadow-sm elevation-2 active:opacity-80"
            >
              <DrinkIcon iconKey={AVATAR_KEYS[avatarIdx]} size={68} />
              <View className="ml-4 flex-1">
                <Text className="text-xl font-extrabold text-ink">
                  {nickname || '咖啡豆仔'}
                </Text>
                <Text className="mt-1 text-xs text-ink-muted">点击更换头像</Text>
              </View>
            </Pressable>

            {/* 资料表单卡 */}
            <View className="mt-5 rounded-3xl border border-black/5 bg-surface px-5 py-2 shadow-sm elevation-2">
              <View className="min-h-[56px] flex-row items-center justify-between border-b border-black/5 py-3">
                <Text className="text-sm font-medium text-ink-muted">昵称</Text>
                <TextInput
                  value={nickname}
                  onChangeText={(t) => setNickname(t.slice(0, 12))}
                  placeholder="2-12 个字符"
                  placeholderTextColor="#9A918A"
                  className="ml-4 flex-1 py-1 text-right text-sm font-bold text-ink"
                />
              </View>

              <Pressable
                onPress={() => setAgeModalVisible(true)}
                className="min-h-[56px] flex-row items-center justify-between border-b border-black/5 py-3 active:opacity-70"
              >
                <Text className="text-sm font-medium text-ink-muted">年龄</Text>
                <View className="flex-row items-center">
                  <Text className="mr-1.5 text-sm font-bold text-ink">
                    {ageRange}
                  </Text>
                  <Ionicons name="chevron-forward" size={16} color="#9A918A" />
                </View>
              </Pressable>

              <View className="min-h-[56px] flex-row items-center justify-between border-b border-black/5 py-3">
                <Text className="text-sm font-medium text-ink-muted">手机号</Text>
                <Text className="text-sm font-semibold text-ink">
                  {user?.phoneMasked ?? '138 **** 2046'}
                </Text>
              </View>

              <Pressable
                onPress={() => router.push('/onboarding')}
                className="min-h-[56px] flex-row items-center justify-between py-3 active:opacity-70"
              >
                <Text className="text-sm font-medium text-ink-muted">口味与品类偏好</Text>
                <View className="flex-row items-center">
                  <Text className="mr-1.5 text-xs font-semibold text-brand">
                    去修改
                  </Text>
                  <Ionicons name="chevron-forward" size={16} color="#E44214" />
                </View>
              </Pressable>
            </View>

            {feedback ? (
              <Text className="mt-4 text-center text-xs font-semibold text-brand">
                {feedback}
              </Text>
            ) : null}

            {/* 保存修改主按钮 */}
            <Pressable
              onPress={() => void handleSave()}
              disabled={saving}
              className="mt-8 min-h-[52px] items-center justify-center rounded-full bg-brand px-6 py-3.5 shadow-md elevation-4 active:opacity-70"
            >
              <Text className="text-base font-bold text-white">
                {saving ? '保存中...' : '保存修改'}
              </Text>
            </Pressable>

            {/* 退出登录与注销账号 */}
            {user ? (
              <View className="mt-6 flex-row gap-3">
                <Pressable
                  onPress={() => setLogoutModalVisible(true)}
                  className="flex-1 min-h-[46px] items-center justify-center rounded-full bg-muted-bg py-3 active:opacity-70"
                >
                  <Text className="text-xs font-bold text-ink">退出登录</Text>
                </Pressable>
                <Pressable
                  onPress={() => setDeleteModalVisible(true)}
                  className="flex-1 min-h-[46px] items-center justify-center rounded-full bg-brand-soft py-3 active:opacity-70"
                >
                  <Text className="text-xs font-bold text-brand">申请注销账号</Text>
                </Pressable>
              </View>
            ) : null}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* 年龄选择弹窗 */}
      <Modal
        visible={ageModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAgeModalVisible(false)}
      >
        <View className="flex-1 items-center justify-center bg-black/45 px-6">
          <View className="w-full max-w-[340px] rounded-3xl bg-surface p-5 shadow-lg elevation-6">
            <Text className="mb-3 text-lg font-bold text-ink">选择年龄段</Text>
            {AGE_OPTIONS.map((opt) => (
              <Pressable
                key={opt}
                onPress={() => {
                  setAgeRange(opt);
                  setAgeModalVisible(false);
                }}
                className={`mb-2 min-h-[44px] flex-row items-center justify-between rounded-2xl px-4 py-3 active:opacity-70 ${
                  ageRange === opt ? 'bg-brand-soft' : 'bg-muted-bg/60'
                }`}
              >
                <Text
                  className={`text-sm font-medium ${
                    ageRange === opt ? 'text-brand' : 'text-ink'
                  }`}
                >
                  {opt}
                </Text>
                {ageRange === opt ? (
                  <Ionicons name="checkmark" size={18} color="#E44214" />
                ) : null}
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>

      <ConfirmModal
        visible={logoutModalVisible}
        title="退出登录"
        message="退出后将清除本机登录态，您的制作记录与个人配方仍安全保存在账号中。"
        confirmText="确认退出"
        onConfirm={() => void handleConfirmLogout()}
        onCancel={() => setLogoutModalVisible(false)}
      />

      <ConfirmModal
        visible={deleteModalVisible}
        title="申请注销账号"
        message="提交注销申请后，您的公开配方与晒单将立即停止展示并进入注销清理流程，确定继续吗？"
        confirmText="确认申请注销"
        destructive
        onConfirm={() => void handleConfirmDeleteAccount()}
        onCancel={() => setDeleteModalVisible(false)}
      />
    </PhoneFrame>
  );
}
