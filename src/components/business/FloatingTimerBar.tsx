import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { computeRemainingMs, formatCountdown } from '@/domain/timer';
import type { TimerTask } from '@/types/models';

interface FloatingTimerBarProps {
  timers: TimerTask[];
  currentStepId: string;
  now: number;
  onJumpToStep: (stepIndex: number) => void;
  onTogglePause: (timer: TimerTask) => void;
}

/**
 * 跨步悬浮多计时器栏（SRS F-007-05）：
 * 展示其他步骤仍在运行或暂停的计时任务，完全复用 domain/timer.ts 纯函数计算剩余时间。
 */
export function FloatingTimerBar({
  timers,
  currentStepId,
  now,
  onJumpToStep,
  onTogglePause,
}: FloatingTimerBarProps) {
  const otherTimers = timers.filter(
    (t) =>
      t.stepId !== currentStepId &&
      (t.status === 'running' || t.status === 'paused')
  );

  if (otherTimers.length === 0) return null;

  return (
    <View className="px-5 py-1.5">
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View className="flex-row gap-2.5">
          {otherTimers.map((task) => {
            const remMs = computeRemainingMs(task, now);
            const text = formatCountdown(remMs, task.kind);
            const isRunning = task.status === 'running';

            return (
              <View
                key={task.id}
                className="min-h-[44px] flex-row items-center rounded-2xl border border-brand/25 bg-brand-soft px-3 py-2 shadow-sm elevation-2"
              >
                <Pressable
                  onPress={() => onJumpToStep(task.stepOrder - 1)}
                  className="flex-row items-center pr-2 active:opacity-70"
                >
                  <Ionicons
                    name={task.kind === 'wait' ? 'time-outline' : 'timer-outline'}
                    size={16}
                    color="#E44214"
                  />
                  <Text className="ml-1.5 text-xs font-bold text-ink">
                    第{task.stepOrder}步 · {task.stepTitle}
                  </Text>
                  <Text className="ml-2 text-xs font-extrabold text-brand">
                    {text}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => onTogglePause(task)}
                  accessibilityLabel={isRunning ? '暂停悬浮计时' : '继续悬浮计时'}
                  className="min-h-[32px] min-w-[32px] items-center justify-center rounded-full bg-surface active:opacity-70"
                >
                  <Ionicons
                    name={isRunning ? 'pause' : 'play'}
                    size={14}
                    color="#E44214"
                  />
                </Pressable>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}
