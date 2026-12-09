import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { recordApi } from '@/api/modules/record';
import { DrinkIcon } from '@/components/DrinkIcon';
import { PhoneFrame } from '@/components/PhoneFrame';
import { DiaryCalendarCard } from '@/components/business/DiaryCalendarCard';
import { isRecoverable } from '@/domain/permission';
import { useAuthStore } from '@/stores/useAuthStore';
import type { BrewRecord } from '@/types/models';

function formatMonthDay(ts: number): string {
  const d = new Date(ts);
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日`;
}

/**
 * P-12 制作日记页（对应 YinShi (1).pdf 第 15 屏，003 V1.0 3.12 节）
 * 含 Flexbox 7 列月历打卡卡 + 按日期倒序记录列表 + 24h 回收站（复用 domain/permission.ts）。
 */
export default function DiaryScreen() {
  const user = useAuthStore((s) => s.user);
  const [year, setYear] = useState(2026);
  const [month, setMonth] = useState(11);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [showRecycleBin, setShowRecycleBin] = useState(false);
  const [records, setRecords] = useState<BrewRecord[]>([]);
  const [deletedRecords, setDeletedRecords] = useState<BrewRecord[]>([]);

  const load = useCallback(async () => {
    const uid = user?.id ?? 'u-001';
    const [activeList, trashList] = await Promise.all([
      recordApi.listMine(uid, false),
      recordApi.listMine(uid, true),
    ]);
    setRecords(activeList);
    setDeletedRecords(trashList.filter((r) => isRecoverable(r)));
  }, [user?.id]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const monthRecords = useMemo(() => {
    return records.filter((r) => {
      const d = new Date(r.finishedAt);
      return d.getFullYear() === year && d.getMonth() + 1 === month;
    });
  }, [month, records, year]);

  const markedDays = useMemo(() => {
    const set = new Set<number>();
    monthRecords.forEach((r) => set.add(new Date(r.finishedAt).getDate()));
    return Array.from(set);
  }, [monthRecords]);

  const displayedList = useMemo(() => {
    if (showRecycleBin) return deletedRecords;
    if (selectedDay === null) return monthRecords;
    return monthRecords.filter(
      (r) => new Date(r.finishedAt).getDate() === selectedDay
    );
  }, [deletedRecords, monthRecords, selectedDay, showRecycleBin]);

  const handleChangeMonth = (delta: number) => {
    setSelectedDay(null);
    const nextDate = new Date(year, month - 1 + delta, 1);
    setYear(nextDate.getFullYear());
    setMonth(nextDate.getMonth() + 1);
  };

  const handleRestore = async (recordId: string) => {
    await recordApi.restore(recordId);
    await load();
  };

  const header = (
    <View className="pb-4">
      <View className="mb-4 flex-row items-center justify-between">
        <View className="flex-row items-center">
          <Pressable
            onPress={() => {
              if (router.canGoBack()) router.back();
              else router.replace('/(tabs)/home');
            }}
            accessibilityLabel="返回"
            className="min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl bg-muted-bg active:opacity-70"
          >
            <Ionicons name="chevron-back" size={22} color="#1F1A17" />
          </Pressable>
          <Text className="ml-4 text-2xl font-extrabold text-ink">制作日记</Text>
        </View>

        <Pressable
          onPress={() => setShowRecycleBin((v) => !v)}
          className={`min-h-[40px] flex-row items-center rounded-full px-3.5 py-2 active:opacity-70 ${
            showRecycleBin ? 'bg-brand' : 'bg-muted-bg'
          }`}
        >
          <Ionicons
            name="trash-outline"
            size={15}
            color={showRecycleBin ? '#FFFFFF' : '#6E655F'}
          />
          <Text
            className={`ml-1.5 text-xs font-semibold ${
              showRecycleBin ? 'text-white' : 'text-ink-muted'
            }`}
          >
            {showRecycleBin ? '返回日记' : `回收站 (${deletedRecords.length})`}
          </Text>
        </Pressable>
      </View>

      {!showRecycleBin ? (
        <DiaryCalendarCard
          year={year}
          month={month}
          markedDays={markedDays}
          selectedDay={selectedDay}
          onSelectDay={setSelectedDay}
          onChangeMonth={handleChangeMonth}
        />
      ) : (
        <View className="rounded-2xl bg-cream px-4 py-3">
          <Text className="text-xs leading-5 text-ink">
            已删除的制作记录保留 24 小时可恢复，恢复后将按原可见范围与审核状态重新判定展示。
          </Text>
        </View>
      )}
    </View>
  );

  return (
    <PhoneFrame>
      <FlatList
        data={displayedList}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={header}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32 }}
        renderItem={({ item }) => (
          <View className="mb-4">
            <Text className="mb-2 text-xs font-bold text-ink-muted">
              {formatMonthDay(item.finishedAt)}
            </Text>
            <Pressable
              onPress={() => {
                if (!showRecycleBin) router.push(`/record/${item.id}` as never);
              }}
              className="flex-row items-center rounded-3xl border border-black/5 bg-surface p-4 shadow-sm elevation-2 active:opacity-70"
            >
              <DrinkIcon
                iconKey={item.recipeCategory === 'alcohol' ? 'gin' : 'latte'}
                size={54}
              />
              <View className="ml-3.5 flex-1">
                <Text className="text-base font-extrabold text-ink">
                  {item.recipeTitle}
                </Text>
                <Text numberOfLines={2} className="mt-1 text-xs leading-5 text-ink-muted">
                  {item.moodText}
                </Text>
                <View className="mt-2 flex-row flex-wrap items-center gap-2">
                  <View className="rounded-full bg-cream px-2.5 py-0.5">
                    <Text className="text-[11px] font-semibold text-brand">
                      {item.visibility === 'public'
                        ? item.reviewStatus === 'approved'
                          ? '公开'
                          : '公开 · 审核中'
                        : '私密'}
                    </Text>
                  </View>
                  <View className="rounded-full bg-muted-bg px-2.5 py-0.5">
                    <Text className="text-[11px] text-ink-muted">
                      {item.recipeCategory === 'coffee' ? '咖啡' : '酒'}
                    </Text>
                  </View>
                </View>
              </View>

              {showRecycleBin ? (
                <Pressable
                  onPress={() => void handleRestore(item.id)}
                  className="ml-2 min-h-[40px] items-center justify-center rounded-xl bg-brand px-3 py-2 active:opacity-70"
                >
                  <Text className="text-xs font-bold text-white">恢复</Text>
                </Pressable>
              ) : null}
            </Pressable>
          </View>
        )}
        ListEmptyComponent={
          <View className="items-center py-12">
            <Text className="text-sm text-ink-muted">
              {showRecycleBin
                ? '回收站为空'
                : `${year} 年 ${month} 月暂无制作记录`}
            </Text>
            {!showRecycleBin ? (
              <Pressable
                onPress={() => router.replace('/(tabs)/category')}
                className="mt-4 min-h-[44px] items-center justify-center rounded-full bg-brand px-5 py-2.5 active:opacity-70"
              >
                <Text className="text-xs font-bold text-white">去分类找一杯</Text>
              </Pressable>
            ) : null}
          </View>
        }
      />
    </PhoneFrame>
  );
}
