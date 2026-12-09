import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, Text, View } from 'react-native';
import { recipeApi } from '@/api/modules/recipe';
import { AlcoholWarningBanner } from '@/components/AlcoholWarningBanner';
import { ConfirmModal } from '@/components/ConfirmModal';
import { DrinkIcon } from '@/components/DrinkIcon';
import { PhoneFrame } from '@/components/PhoneFrame';
import { BrewCompletionModal } from '@/components/business/BrewCompletionModal';
import { FloatingTimerBar } from '@/components/business/FloatingTimerBar';
import { formatIngredientAmount } from '@/domain/measurement';
import { computeRemainingMs, formatCountdown } from '@/domain/timer';
import { useAuthStore } from '@/stores/useAuthStore';
import { useBrewingStore } from '@/stores/useBrewingStore';
import type { TimerTask } from '@/types/models';

const STEP_DEBOUNCE_MS = 500;

/**
 * P-05 单步制作引导与步骤计时页（对应 YinShi (1).pdf 第 11 屏，003 V1.0 3.5 节）
 * 严格解耦：全部计时计算复用 domain/timer.ts 与 useBrewingStore.ts，监听 AppState 校准后台时间戳。
 */
export default function BrewGuideScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useAuthStore((s) => s.user);
  const setPendingAction = useAuthStore((s) => s.setPendingAction);

  const recipeSnapshot = useBrewingStore((s) => s.recipeSnapshot);
  const progress = useBrewingStore((s) => s.progress);
  const timers = useBrewingStore((s) => s.timers);
  const expiredNotice = useBrewingStore((s) => s.expiredNotice);
  const startBrewing = useBrewingStore((s) => s.startBrewing);
  const goToStep = useBrewingStore((s) => s.goToStep);
  const setMeasurementMode = useBrewingStore((s) => s.setMeasurementMode);
  const startOrResumeStepTimer = useBrewingStore((s) => s.startOrResumeStepTimer);
  const pauseTimer = useBrewingStore((s) => s.pauseTimer);
  const resetTimer = useBrewingStore((s) => s.resetTimer);
  const dismissExpiredNotice = useBrewingStore((s) => s.dismissExpiredNotice);
  const recalculateTimers = useBrewingStore((s) => s.recalculateTimers);
  const clearBrewing = useBrewingStore((s) => s.clearBrewing);

  const [now, setNow] = useState(() => Date.now());
  const [exitModalVisible, setExitModalVisible] = useState(false);
  const [completionVisible, setCompletionVisible] = useState(false);
  const [timerError, setTimerError] = useState<string | null>(null);
  const lastStepActionRef = useRef(0);

  // 若直接通过链接进入而无快照，自动加载配方并初始化会话
  useEffect(() => {
    if (!id) return;
    if (recipeSnapshot && recipeSnapshot.id === id && progress) return;
    void (async () => {
      const res = await recipeApi.getDetail(id, user?.id ?? null);
      if (res.recipe) {
        await startBrewing(res.recipe, 'household');
      }
    })();
  }, [id, progress, recipeSnapshot, startBrewing, user?.id]);

  // 定时刷新显示 + AppState 切回前台基于时间戳校准
  useEffect(() => {
    const tick = setInterval(() => {
      setNow(Date.now());
      recalculateTimers();
    }, 500);

    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        setNow(Date.now());
        recalculateTimers();
      }
    });

    return () => {
      clearInterval(tick);
      sub.remove();
    };
  }, [recalculateTimers]);

  if (!recipeSnapshot || !progress) {
    return (
      <PhoneFrame>
        <View className="flex-1 items-center justify-center bg-canvas">
          <Text className="text-sm text-ink-muted">正在准备制作步骤...</Text>
        </View>
      </PhoneFrame>
    );
  }

  const totalSteps = recipeSnapshot.steps.length;
  const stepIndex = Math.min(progress.currentStepIndex, totalSteps - 1);
  const currentStep = recipeSnapshot.steps[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === totalSteps - 1;
  const progressRatio = totalSteps > 0 ? (stepIndex + 1) / totalSteps : 1;

  const stepTimer = timers.find((t) => t.stepId === currentStep.id) ?? null;
  const hasTimer = Boolean(currentStep.timerSeconds && currentStep.timerKind);
  const displayRemainingMs = stepTimer
    ? computeRemainingMs(stepTimer, now)
    : (currentStep.timerSeconds ?? 0) * 1000;
  const displayTimeText = hasTimer
    ? formatCountdown(displayRemainingMs, currentStep.timerKind)
    : null;
  const isRunning = stepTimer?.status === 'running';

  const stepIngredients = recipeSnapshot.ingredients.filter((ing) =>
    currentStep.ingredientIds?.includes(ing.id)
  );

  const runDebounced = (fn: () => void) => {
    const ts = Date.now();
    if (ts - lastStepActionRef.current < STEP_DEBOUNCE_MS) return;
    lastStepActionRef.current = ts;
    fn();
  };

  const handleToggleCurrentTimer = async () => {
    if (!hasTimer) return;
    if (stepTimer && stepTimer.status === 'running') {
      await pauseTimer(stepTimer.id);
      return;
    }
    const res = await startOrResumeStepTimer(currentStep);
    if (!res.ok && res.error) {
      setTimerError(res.error);
    }
  };

  const handleToggleFloatingTimer = (task: TimerTask) => {
    if (task.status === 'running') {
      void pauseTimer(task.id);
    } else {
      const targetStep = recipeSnapshot.steps.find((s) => s.id === task.stepId);
      if (targetStep) {
        void startOrResumeStepTimer(targetStep);
      }
    }
  };

  const handleNextOrFinish = () => {
    runDebounced(() => {
      if (isLast) {
        setCompletionVisible(true);
      } else {
        void goToStep(stepIndex + 1);
      }
    });
  };

  const handleRecordNow = () => {
    setCompletionVisible(false);
    if (!user) {
      setPendingAction({
        type: 'create_record',
        redirectTo: '/record/new',
      });
      router.push('/login');
      return;
    }
    router.push('/record/new' as never);
  };

  const handleSkipRecord = async () => {
    setCompletionVisible(false);
    await clearBrewing();
    router.replace('/(tabs)/home');
  };

  const elapsedMinutes = Math.round((now - progress.startedAt) / 60000);

  return (
    <PhoneFrame>
      <View className="flex-1 bg-canvas">
        {/* 顶部退出 + 计量切换 + 进度条 */}
        <View className="px-5 pt-3">
          <View className="flex-row items-center justify-between">
            <Pressable
              onPress={() => setExitModalVisible(true)}
              className="min-h-[44px] flex-row items-center pr-3 active:opacity-70"
            >
              <View className="min-h-[40px] min-w-[40px] items-center justify-center rounded-2xl bg-muted-bg">
                <Ionicons name="chevron-back" size={20} color="#1F1A17" />
              </View>
              <Text className="ml-3 text-lg font-extrabold text-ink">退出</Text>
            </Pressable>

            {/* CR-001 制作中即时切换计量模式 */}
            <Pressable
              onPress={() =>
                void setMeasurementMode(
                  progress.measurementMode === 'household'
                    ? 'standard'
                    : 'household'
                )
              }
              className="min-h-[40px] flex-row items-center rounded-full bg-muted-bg px-3.5 py-2 active:opacity-70"
            >
              <Ionicons name="swap-horizontal" size={15} color="#E44214" />
              <Text className="ml-1.5 text-xs font-bold text-ink">
                {progress.measurementMode === 'household' ? '容量参考' : '精准用量'}
              </Text>
            </Pressable>
          </View>

          <View className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted-bg">
            <View
              style={{ width: `${Math.round(progressRatio * 100)}%` }}
              className="h-full rounded-full bg-brand"
            />
          </View>
        </View>

        {/* 酒类固定风险提示 */}
        {recipeSnapshot.category === 'alcohol' ? <AlcoholWarningBanner /> : null}

        {/* 跨步悬浮计时器栏 */}
        <FloatingTimerBar
          timers={timers}
          currentStepId={currentStep.id}
          now={now}
          onJumpToStep={(idx) => void goToStep(idx)}
          onTogglePause={handleToggleFloatingTimer}
        />

        {/* 单步核心视图 */}
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'space-between',
            paddingHorizontal: 24,
            paddingVertical: 16,
          }}
          showsVerticalScrollIndicator={false}
        >
          {/* 上一步红色方钮 + 步骤计数 */}
          <View className="items-center">
            <Pressable
              onPress={() => runDebounced(() => void goToStep(stepIndex - 1))}
              disabled={isFirst}
              className={`min-h-[68px] min-w-[76px] items-center justify-center rounded-2xl px-4 py-3 active:opacity-70 ${
                isFirst ? 'bg-muted-bg opacity-50' : 'bg-brand shadow-md elevation-4'
              }`}
            >
              <Ionicons
                name="chevron-up"
                size={20}
                color={isFirst ? '#6E655F' : '#FFFFFF'}
              />
              <Text
                className={`mt-0.5 text-xs font-bold ${
                  isFirst ? 'text-ink-muted' : 'text-white'
                }`}
              >
                上一步
              </Text>
            </Pressable>
            <Text className="mt-2.5 text-xs font-semibold text-ink-muted">
              第 {stepIndex + 1} 步 · 共 {totalSteps} 步（{currentStep.shortTitle}）
            </Text>
          </View>

          {/* 中央超大计时器 / 步骤展示 */}
          <View className="my-6 items-center">
            {hasTimer && displayTimeText ? (
              <Pressable
                onPress={() => void handleToggleCurrentTimer()}
                className="items-center active:opacity-80"
              >
                <Text className="text-7xl font-black tracking-tight text-ink">
                  {displayTimeText}
                </Text>
                <View className="mt-2 flex-row items-center gap-2">
                  <View className="rounded-full bg-brand-soft px-3 py-1">
                    <Text className="text-xs font-semibold text-brand">
                      {currentStep.timerKind === 'wait'
                        ? '等待提醒 · 按到期时间戳计'
                        : isRunning
                        ? '计时中 · 点击暂停'
                        : stepTimer?.status === 'completed'
                        ? '本步计时已结束'
                        : '点击开始本步计时'}
                    </Text>
                  </View>
                  {stepTimer ? (
                    <Pressable
                      onPress={() => void resetTimer(stepTimer.id)}
                      className="min-h-[32px] justify-center rounded-full bg-muted-bg px-3 py-1 active:opacity-70"
                    >
                      <Text className="text-xs font-semibold text-ink-muted">重置</Text>
                    </Pressable>
                  ) : null}
                </View>
              </Pressable>
            ) : (
              <View className="items-center">
                <DrinkIcon iconKey={recipeSnapshot.iconKey} size={88} />
                <Text className="mt-3 text-sm font-semibold text-ink-muted">
                  本步无需计时，完成后点下一步
                </Text>
              </View>
            )}

            {/* 步骤操作说明 */}
            <Text className="mt-8 text-center text-xl font-extrabold leading-8 text-ink">
              {currentStep.instruction}
            </Text>

            {/* 本步原料用量（随计量切换同步变化） */}
            {stepIngredients.length > 0 ? (
              <View className="mt-4 w-full flex-row flex-wrap justify-center gap-2">
                {stepIngredients.map((ing) => {
                  const formatted = formatIngredientAmount(
                    ing,
                    progress.measurementMode
                  );
                  return (
                    <View
                      key={ing.id}
                      className="rounded-full border border-black/5 bg-surface px-3.5 py-1.5 shadow-sm elevation-1"
                    >
                      <Text className="text-xs font-bold text-ink">
                        {ing.name} {formatted.text}
                      </Text>
                    </View>
                  );
                })}
              </View>
            ) : null}

            {/* 顺手一句提示卡 */}
            {currentStep.tip ? (
              <View className="mt-5 w-full rounded-2xl bg-cream px-4 py-3.5">
                <Text className="text-xs font-bold text-brand">顺手一句</Text>
                <Text className="mt-1 text-xs leading-5 text-ink">
                  {currentStep.tip}
                </Text>
              </View>
            ) : null}
          </View>

          <View />
        </ScrollView>

        {/* 底部控制栏：暂停/继续 + 下一步/完成 + 跳过 */}
        <View className="flex-row items-center justify-between px-6 pb-7 pt-3">
          <Pressable
            onPress={() => void handleToggleCurrentTimer()}
            disabled={!hasTimer}
            accessibilityLabel={isRunning ? '暂停计时' : '开始计时'}
            className={`min-h-[56px] min-w-[56px] items-center justify-center rounded-full border border-black/5 bg-surface shadow-md elevation-4 active:opacity-70 ${
              !hasTimer ? 'opacity-40' : ''
            }`}
          >
            <Ionicons
              name={isRunning ? 'pause' : 'play'}
              size={24}
              color="#1F1A17"
            />
          </Pressable>

          <Pressable
            onPress={handleNextOrFinish}
            className="mx-4 flex-1 min-h-[58px] flex-row items-center justify-center rounded-full bg-brand px-6 py-3.5 shadow-md elevation-4 active:opacity-70"
          >
            <Text className="text-lg font-extrabold text-white">
              {isLast ? '完成制作' : '下一步 →'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              if (!isLast) runDebounced(() => void goToStep(stepIndex + 1));
              else setCompletionVisible(true);
            }}
            accessibilityLabel="跳过当前步骤"
            className="min-h-[56px] min-w-[56px] items-center justify-center rounded-full border border-black/5 bg-surface shadow-md elevation-4 active:opacity-70"
          >
            <Ionicons name="play-skip-forward-outline" size={22} color="#1F1A17" />
          </Pressable>
        </View>
      </View>

      {/* 退出确认弹窗（保存步号进度） */}
      <ConfirmModal
        visible={exitModalVisible}
        title="暂存进度并退出？"
        message={`当前停在第 ${stepIndex + 1} 步，退出后系统将为你保留制作进度，下次进入可继续制作。`}
        confirmText="保存并退出"
        cancelText="继续制作"
        onConfirm={() => {
          setExitModalVisible(false);
          router.back();
        }}
        onCancel={() => setExitModalVisible(false)}
      />

      {/* 到点提醒弹窗（不自动跳步，需手动确认） */}
      <ConfirmModal
        visible={Boolean(expiredNotice)}
        title="计时到点提醒"
        message={
          expiredNotice
            ? `第 ${expiredNotice.stepOrder} 步「${expiredNotice.stepTitle}」计时已结束，确认后可继续下一步操作。`
            : ''
        }
        confirmText="我知道了"
        hideCancel
        onConfirm={dismissExpiredNotice}
        onCancel={dismissExpiredNotice}
      />

      {/* 超过 2 个并发计时提示 */}
      <ConfirmModal
        visible={Boolean(timerError)}
        title="计时数量已达上限"
        message={timerError ?? ''}
        confirmText="知道了"
        hideCancel
        onConfirm={() => setTimerError(null)}
        onCancel={() => setTimerError(null)}
      />

      {/* 完成制作弹窗 */}
      <BrewCompletionModal
        visible={completionVisible}
        recipeTitle={recipeSnapshot.title}
        iconKey={recipeSnapshot.iconKey}
        elapsedMinutes={elapsedMinutes}
        onRecord={handleRecordNow}
        onSkip={() => void handleSkipRecord()}
      />
    </PhoneFrame>
  );
}
