import type { TimerKind, TimerTask } from '@/types/models';

export const MAX_ACTIVE_TIMERS = 2;
export const MIN_ACTIVE_TIMER_SEC = 10;
export const MAX_ACTIVE_TIMER_SEC = 600;
export const MIN_WAIT_TIMER_SEC = 60;
export const MAX_WAIT_TIMER_SEC = 86400;

/**
 * 基于真实时间戳计算计时任务当前剩余毫秒数。
 * 运行中按 targetEndAt - now 重算；暂停中冻结 pausedRemainingMs，不累计后台流逝。
 */
export function computeRemainingMs(task: TimerTask, now: number = Date.now()): number {
  if (task.status === 'completed') return 0;
  if (task.status === 'idle') return task.initialDurationMs;
  if (task.status === 'paused') {
    return Math.max(0, task.pausedRemainingMs ?? task.initialDurationMs);
  }
  if (task.targetEndAt === null) return task.initialDurationMs;
  return Math.max(0, task.targetEndAt - now);
}

/** 判断计时任务是否已到期 */
export function isTimerExpired(task: TimerTask, now: number = Date.now()): boolean {
  if (task.status === 'completed') return true;
  if (task.status !== 'running') return false;
  return computeRemainingMs(task, now) <= 0;
}

/** 校验当前同时运行的操作倒计时数量是否允许再启动一个 */
export function canStartActiveTimer(tasks: TimerTask[]): boolean {
  const runningActiveCount = tasks.filter(
    (t) => t.kind === 'active' && t.status === 'running'
  ).length;
  return runningActiveCount < MAX_ACTIVE_TIMERS;
}

/** 格式化倒计时或等待提醒文本 */
export function formatCountdown(ms: number, kind: TimerKind = 'active'): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  if (kind === 'wait' && totalSec >= 3600) {
    const hours = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    return mins > 0 ? `${hours} 小时 ${mins} 分` : `${hours} 小时`;
  }
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  return `${mm}:${ss}`;
}

/** 将运行中的计时任务集合按当前时间戳同步刷新状态 */
export function syncTimersWithNow(
  tasks: TimerTask[],
  now: number = Date.now()
): { updated: TimerTask[]; newlyCompleted: TimerTask[] } {
  const newlyCompleted: TimerTask[] = [];
  const updated = tasks.map((task) => {
    if (task.status !== 'running') return task;
    const rem = computeRemainingMs(task, now);
    if (rem <= 0) {
      const completedTask: TimerTask = {
        ...task,
        status: 'completed',
        pausedRemainingMs: 0,
      };
      newlyCompleted.push(completedTask);
      return completedTask;
    }
    return task;
  });
  return { updated, newlyCompleted };
}
