import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

interface DiaryCalendarCardProps {
  year: number;
  month: number; // 1..12
  markedDays: number[];
  selectedDay: number | null;
  onSelectDay: (day: number | null) => void;
  onChangeMonth: (delta: number) => void;
}

const WEEK_HEADERS = ['一', '二', '三', '四', '五', '六', '日'];

/**
 * P-12 制作日记月历打卡卡（纯 Flexbox 7 列等宽布局，严格禁用 CSS Grid）
 */
export function DiaryCalendarCard({
  year,
  month,
  markedDays,
  selectedDay,
  onSelectDay,
  onChangeMonth,
}: DiaryCalendarCardProps) {
  const firstDay = new Date(year, month - 1, 1);
  // 周一=0 .. 周日=6
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month, 0).getDate();

  const cells: Array<number | null> = [
    ...Array.from({ length: startOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  return (
    <View className="rounded-3xl border border-black/5 bg-surface p-4 shadow-sm elevation-2">
      {/* 年月与翻月 */}
      <View className="mb-3 flex-row items-center justify-between px-1">
        <Text className="text-base font-extrabold text-ink">
          {year} 年 {month} 月
        </Text>
        <View className="flex-row items-center gap-1">
          <Pressable
            onPress={() => onChangeMonth(-1)}
            accessibilityLabel="上个月"
            className="min-h-[40px] min-w-[40px] items-center justify-center rounded-xl active:opacity-70"
          >
            <Ionicons name="chevron-back" size={18} color="#6E655F" />
          </Pressable>
          <Pressable
            onPress={() => onChangeMonth(1)}
            accessibilityLabel="下个月"
            className="min-h-[40px] min-w-[40px] items-center justify-center rounded-xl active:opacity-70"
          >
            <Ionicons name="chevron-forward" size={18} color="#6E655F" />
          </Pressable>
        </View>
      </View>

      {/* 星期表头（Flexbox 7 列等宽） */}
      <View className="mb-2 flex-row">
        {WEEK_HEADERS.map((w) => (
          <View key={w} style={{ width: '14.285%' }} className="items-center py-1">
            <Text className="text-xs font-medium text-ink-muted">{w}</Text>
          </View>
        ))}
      </View>

      {/* 日期网格（Flexbox 7 列等宽换行） */}
      <View className="flex-row flex-wrap">
        {cells.map((day, idx) => {
          if (day === null) {
            return <View key={`empty-${idx}`} style={{ width: '14.285%' }} className="py-2" />;
          }
          const isMarked = markedDays.includes(day);
          const isSelected = selectedDay === day;

          return (
            <View
              key={`day-${day}`}
              style={{ width: '14.285%' }}
              className="items-center py-1"
            >
              <Pressable
                onPress={() => onSelectDay(isSelected ? null : day)}
                className={`h-9 w-9 items-center justify-center rounded-xl active:opacity-70 ${
                  isSelected
                    ? 'bg-brand shadow-sm elevation-2'
                    : isMarked
                    ? 'bg-cream'
                    : 'bg-transparent'
                }`}
              >
                <Text
                  className={`text-sm ${
                    isSelected
                      ? 'font-extrabold text-white'
                      : isMarked
                      ? 'font-bold text-brand'
                      : 'text-ink'
                  }`}
                >
                  {day}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}
