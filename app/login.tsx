import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ConfirmModal } from '@/components/ConfirmModal';
import { PhoneFrame } from '@/components/PhoneFrame';
import { authApi } from '@/api/modules/auth';
import { useAuthStore } from '@/stores/useAuthStore';
import { useUserStore } from '@/stores/useUserStore';

/**
 * P2 登录 / 注册页（对应 YinShi (1).pdf 第 2 页，SRS F-016）
 * 严格遵循 mobile-ui.md：KeyboardAvoidingView、点击空白收起键盘、双端阴影与安全区。
 */
export default function LoginScreen() {
  const [phone, setPhone] = useState('13800132046');
  const [isEditingPhone, setIsEditingPhone] = useState(false);
  const [code, setCode] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [modalInfo, setModalInfo] = useState<{
    visible: boolean;
    title: string;
    message: string;
  }>({ visible: false, title: '', message: '' });

  const loginWithPhone = useAuthStore((s) => s.loginWithPhone);
  const consumePendingAction = useAuthStore((s) => s.consumePendingAction);

  useEffect(() => {
    if (countdown <= 0) return;
    const id = setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [countdown]);

  const maskedPhone =
    phone.length >= 7
      ? `${phone.slice(0, 3)} **** ${phone.slice(-4)}`
      : phone || '请输入手机号';

  const handleSendCode = async () => {
    setErrorMsg(null);
    const cleaned = phone.replace(/\s+/g, '');
    if (cleaned.length < 11) {
      setErrorMsg('请输入有效的 11 位手机号');
      return;
    }
    try {
      await authApi.sendVerificationCode(cleaned);
      setCountdown(60);
      setCode('123456');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '验证码发送失败，请重试');
    }
  };

  const handleLogin = async () => {
    setErrorMsg(null);
    if (Platform.OS !== 'web') Keyboard.dismiss();
    const cleaned = phone.replace(/\s+/g, '');
    if (cleaned.length < 11) {
      setErrorMsg('请输入有效的 11 位手机号');
      return;
    }
    if (code.trim().length < 4) {
      setErrorMsg('请输入 6 位验证码（Mock 演示可先点“获取验证码”）');
      return;
    }

    setSubmitting(true);
    try {
      await loginWithPhone(cleaned, code.trim());
      const pending = consumePendingAction();
      if (pending?.redirectTo) {
        router.replace(pending.redirectTo as never);
        return;
      }
      const done = await useUserStore.getState().checkOnboardingDone();
      router.replace(done ? '/(tabs)/home' : '/onboarding');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '登录失败，请检查验证码');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDismissKeyboard = () => {
    if (Platform.OS !== 'web') {
      Keyboard.dismiss();
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/home');
    }
  };

  return (
    <PhoneFrame>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1 bg-canvas"
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Pressable
            onPress={handleDismissKeyboard}
            className="flex-1 justify-between px-6 pb-8 pt-4"
          >
            <View>
              {/* 顶部导航 */}
              <View className="flex-row items-center">
                <Pressable
                  onPress={handleBack}
                  accessibilityLabel="返回"
                  className="min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl bg-muted-bg active:opacity-70"
                >
                  <Ionicons name="chevron-back" size={22} color="#1F1A17" />
                </Pressable>
                <Text className="ml-4 text-2xl font-bold text-ink">登录 / 注册</Text>
              </View>

              {/* 手机号 */}
              <View className="mt-12">
                <Text className="mb-2.5 text-sm font-semibold text-ink">手机号</Text>
                <View className="min-h-[52px] flex-row items-center justify-between rounded-2xl border border-black/5 bg-muted-bg/75 px-4 py-2">
                  {isEditingPhone ? (
                    <TextInput
                      value={phone}
                      onChangeText={setPhone}
                      keyboardType="phone-pad"
                      maxLength={11}
                      placeholder="请输入 11 位手机号"
                      placeholderTextColor="#9A918A"
                      className="flex-1 py-2 text-base text-ink"
                      autoFocus
                    />
                  ) : (
                    <Text className="flex-1 py-2 text-base font-medium text-ink">
                      {maskedPhone}
                    </Text>
                  )}
                  <Pressable
                    onPress={() => setIsEditingPhone((v) => !v)}
                    className="min-h-[44px] min-w-[44px] items-end justify-center px-1 active:opacity-70"
                  >
                    <Text className="text-sm font-medium text-ink-muted">
                      {isEditingPhone ? '完成' : '更换'}
                    </Text>
                  </Pressable>
                </View>
              </View>

              {/* 验证码 */}
              <View className="mt-6">
                <Text className="mb-2.5 text-sm font-semibold text-ink">验证码</Text>
                <View className="min-h-[52px] flex-row items-center justify-between rounded-2xl border border-black/5 bg-muted-bg/75 px-4 py-2">
                  <TextInput
                    value={code}
                    onChangeText={setCode}
                    keyboardType="number-pad"
                    maxLength={6}
                    placeholder="输入 6 位验证码"
                    placeholderTextColor="#9A918A"
                    className="flex-1 py-2 text-base text-ink"
                  />
                  <Pressable
                    onPress={() => void handleSendCode()}
                    disabled={countdown > 0}
                    className="min-h-[44px] items-end justify-center pl-3 active:opacity-70"
                  >
                    <Text
                      className={`text-sm font-semibold ${
                        countdown > 0 ? 'text-ink-muted' : 'text-brand'
                      }`}
                    >
                      {countdown > 0 ? `${countdown}s 后重发` : '获取验证码'}
                    </Text>
                  </Pressable>
                </View>
              </View>

              <Text className="mt-4 text-center text-xs text-ink-muted">
                未注册的手机号验证通过后将自动创建账号
              </Text>

              {errorMsg ? (
                <Text className="mt-3 text-center text-xs font-medium text-red-600">
                  {errorMsg}
                </Text>
              ) : null}

              {/* 主登录按钮 */}
              <Pressable
                onPress={() => void handleLogin()}
                disabled={submitting}
                className="mt-8 min-h-[52px] items-center justify-center rounded-full bg-brand px-6 py-3.5 shadow-md elevation-4 active:opacity-70"
              >
                <Text className="text-base font-bold text-white">
                  {submitting ? '登录中...' : '登录 / 注册'}
                </Text>
              </Pressable>
            </View>

            {/* 底部协议与快捷登录 */}
            <View className="mt-12 items-center">
              <View className="flex-row flex-wrap items-center justify-center">
                <Text className="text-xs text-ink-muted">登录即代表同意 </Text>
                <Pressable
                  onPress={() =>
                    setModalInfo({
                      visible: true,
                      title: '用户协议',
                      message:
                        '欢迎使用「饮时」。您上传的原创配方与公开记录须符合内容规范，含酒精内容仅限年满 18 周岁的成年人查看与制作。',
                    })
                  }
                  className="py-1 active:opacity-70"
                >
                  <Text className="text-xs font-semibold text-brand">用户协议</Text>
                </Pressable>
                <Text className="text-xs text-ink-muted"> 与 </Text>
                <Pressable
                  onPress={() =>
                    setModalInfo({
                      visible: true,
                      title: '隐私政策',
                      message:
                        '您的私密制作记录仅本人可见，偏好档案仅用于「猜你想做」推荐与酒类合规保护，支持随时在个人中心申请账号注销。',
                    })
                  }
                  className="py-1 active:opacity-70"
                >
                  <Text className="text-xs font-semibold text-brand">隐私政策</Text>
                </Pressable>
              </View>

              <View className="mt-5 flex-row items-center justify-center gap-4">
                {[
                  { icon: 'chatbubble-ellipses-outline' as const, label: '微信登录' },
                  { icon: 'logo-apple' as const, label: 'Apple 登录' },
                  { icon: 'phone-portrait-outline' as const, label: '本机一键登录' },
                ].map((item) => (
                  <Pressable
                    key={item.label}
                    accessibilityLabel={item.label}
                    onPress={() =>
                      setModalInfo({
                        visible: true,
                        title: item.label,
                        message:
                          '当前处于 Mock 演示模式，请点击“获取验证码”后使用手机号验证码快速体验登录流程。',
                      })
                    }
                    className="min-h-[48px] min-w-[48px] items-center justify-center rounded-2xl bg-muted-bg/80 px-3 py-3 shadow-sm elevation-2 active:opacity-70"
                  >
                    <Ionicons name={item.icon} size={22} color="#1F1A17" />
                  </Pressable>
                ))}
              </View>

              <View className="mt-6 flex-row items-center">
                <Text className="text-xs text-ink-muted">还没有账号？</Text>
                <Pressable
                  onPress={() => {
                    setIsEditingPhone(true);
                    void handleSendCode();
                  }}
                  className="min-h-[44px] justify-center px-1 active:opacity-70"
                >
                  <Text className="text-xs font-semibold text-brand">立即注册</Text>
                </Pressable>
              </View>
            </View>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>

      <ConfirmModal
        visible={modalInfo.visible}
        title={modalInfo.title}
        message={modalInfo.message}
        confirmText="我知道了"
        hideCancel
        onConfirm={() => setModalInfo({ visible: false, title: '', message: '' })}
        onCancel={() => setModalInfo({ visible: false, title: '', message: '' })}
      />
    </PhoneFrame>
  );
}
