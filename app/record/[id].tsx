import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { USE_MOCK } from '@/api/adapter';
import { recordApi } from '@/api/modules/record';
import { ConfirmModal } from '@/components/ConfirmModal';
import { DrinkIcon } from '@/components/DrinkIcon';
import { PhoneFrame } from '@/components/PhoneFrame';
import { RecordFormView } from '@/components/business/RecordFormView';
import { useAuthStore } from '@/stores/useAuthStore';
import { useBrewingStore } from '@/stores/useBrewingStore';
import type { BrewRecord, IconKey, Visibility } from '@/types/models';

function formatRecordTime(ts: number): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}.${m}.${day} · ${hh}:${mm}`;
}

function getVisibilityLabel(record: BrewRecord): string {
  if (record.visibility === 'private') return '私密 · 仅自己可见';
  if (record.reviewStatus === 'approved') return '公开 · 已同步到配方晒单区';
  if (record.reviewStatus === 'pending') return '公开 · 审核中';
  if (record.reviewStatus === 'rejected') return '公开 · 审核未通过';
  return '公开 · 已下架';
}

function imageToIcon(uri?: string): IconKey {
  if (uri === 'mock://cold-brew') return 'cold_brew';
  if (uri === 'mock://gin-tonic') return 'gin';
  if (uri === 'mock://mocha') return 'mocha';
  return 'latte';
}

/**
 * P-06 制作记录页（对应 YinShi (1).pdf 第 14 屏，003 V1.0 3.6 节 & SQ-01）：
 * - id === 'new'：制作完成后进入新增态；
 * - id !== 'new'：查看、编辑、切换公开/私密、删除（24h 回收站）。
 */
export default function BrewRecordScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNewMode = id === 'new';

  const user = useAuthStore((s) => s.user);
  const setPendingAction = useAuthStore((s) => s.setPendingAction);
  const recipeSnapshot = useBrewingStore((s) => s.recipeSnapshot);
  const progress = useBrewingStore((s) => s.progress);
  const clearBrewing = useBrewingStore((s) => s.clearBrewing);

  const [record, setRecord] = useState<BrewRecord | null>(null);
  const [loading, setLoading] = useState(!isNewMode);
  const [isEditing, setIsEditing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const idempotencyKeyRef = useRef(`rec-idem-${Date.now()}`);

  useEffect(() => {
    if (isNewMode) {
      if (!user) {
        setPendingAction({ type: 'create_record', redirectTo: '/record/new' });
        router.replace('/login');
      }
      return;
    }
    let active = true;
    const load = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const res = await recordApi.getDetail(id, user?.id ?? 'u-001');
        if (active) setRecord(res);
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [id, isNewMode, setPendingAction, user]);

  // 新增态（P-05 末步完成后进入）
  if (isNewMode) {
    const title = recipeSnapshot?.title ?? '冷萃咖啡';
    const category = recipeSnapshot?.category ?? 'coffee';
    const recipeId = recipeSnapshot?.id ?? 'r-cold-brew';
    const nowTs = Date.now();

    const handleCreate = async (data: {
      moodText: string;
      images: string[];
      visibility: Visibility;
    }) => {
      if (submitting) return;
      setSubmitting(true);
      try {
        await recordApi.create({
          userId: user?.id ?? 'u-001',
          authorNickname: user?.nickname ?? '咖啡豆仔',
          recipeId,
          recipeTitle: title,
          recipeCategory: category,
          measurementMode: progress?.measurementMode ?? 'household',
          startedAt: progress?.startedAt ?? nowTs - 300_000,
          finishedAt: nowTs,
          moodText: data.moodText,
          images: data.images,
          visibility: data.visibility,
          idempotencyKey: idempotencyKeyRef.current,
        });
        await clearBrewing();
        router.replace('/diary' as never);
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <PhoneFrame>
        <RecordFormView
          mode="create"
          recipeTitle={title}
          recipeCategory={category}
          timeLabel={formatRecordTime(nowTs)}
          submitting={submitting}
          onSubmit={(d) => void handleCreate(d)}
          onCancel={() => router.back()}
        />
      </PhoneFrame>
    );
  }

  if (loading) {
    return (
      <PhoneFrame>
        <View className="flex-1 items-center justify-center bg-canvas">
          <Text className="text-sm text-ink-muted">正在加载制作记录...</Text>
        </View>
      </PhoneFrame>
    );
  }

  if (!record) {
    return (
      <PhoneFrame>
        <View className="flex-1 items-center justify-center bg-canvas px-6">
          <Text className="text-base font-bold text-ink">未找到该制作记录</Text>
          <Pressable
            onPress={() => router.replace('/diary' as never)}
            className="mt-4 min-h-[44px] items-center justify-center rounded-full bg-brand px-6 py-3 active:opacity-70"
          >
            <Text className="text-sm font-bold text-white">返回制作日记</Text>
          </Pressable>
        </View>
      </PhoneFrame>
    );
  }

  // 编辑态
  if (isEditing) {
    const handleEditSave = async (data: {
      moodText: string;
      images: string[];
      visibility: Visibility;
    }) => {
      setSubmitting(true);
      try {
        const updated = await recordApi.update(record.id, {
          moodText: data.moodText,
          images: data.images,
        });
        if (updated) setRecord(updated);
        setIsEditing(false);
        setStatusMessage('记录已更新');
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <PhoneFrame>
        <RecordFormView
          mode="edit"
          recipeTitle={record.recipeTitle}
          recipeCategory={record.recipeCategory}
          timeLabel={formatRecordTime(record.finishedAt)}
          initialMood={record.moodText}
          initialImages={record.images}
          initialVisibility={record.visibility}
          submitting={submitting}
          onSubmit={(d) => void handleEditSave(d)}
          onCancel={() => setIsEditing(false)}
        />
      </PhoneFrame>
    );
  }

  // 查看态（匹配 YinShi (1).pdf 第 14 屏）
  const handleToggleVisibility = async () => {
    const next: Visibility = record.visibility === 'public' ? 'private' : 'public';
    const updated = await recordApi.switchVisibility(record.id, next);
    if (updated) {
      setRecord(updated);
      setStatusMessage(
        next === 'public'
          ? '已设为公开，进入审核队列（通过后同步至晒单区）'
          : '已设为私密，已从公开晒单区撤下'
      );
    }
  };

  const handleMockApprove = async () => {
    const updated = await recordApi.approveMock(record.id);
    if (updated) {
      setRecord(updated);
      setStatusMessage('Mock 审核已通过，该记录现已在配方晒单区展示');
    }
  };

  const handleConfirmDelete = async () => {
    setDeleteModalVisible(false);
    await recordApi.softDelete(record.id);
    router.replace('/diary' as never);
  };

  return (
    <PhoneFrame>
      <View className="flex-1 bg-canvas">
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 32 }}
          className="px-5 pt-3"
        >
          {/* 顶部栏 */}
          <View className="flex-row items-center">
            <Pressable
              onPress={() => {
                if (router.canGoBack()) router.back();
                else router.replace('/diary' as never);
              }}
              accessibilityLabel="返回"
              className="min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl bg-muted-bg active:opacity-70"
            >
              <Ionicons name="chevron-back" size={22} color="#1F1A17" />
            </Pressable>
            <Text className="ml-4 text-2xl font-extrabold text-ink">制作记录</Text>
          </View>

          {/* 成品大图 */}
          <View className="mt-6 items-center justify-center rounded-3xl bg-cream/70 py-8 shadow-sm elevation-2">
            <DrinkIcon iconKey={imageToIcon(record.images[0])} size={140} />
          </View>

          {/* 信息卡 */}
          <View className="mt-6 rounded-3xl bg-cream p-5 shadow-sm elevation-2">
            <Text className="text-xl font-extrabold text-ink">
              {record.recipeTitle}
            </Text>
            <Text className="mt-1.5 text-xs text-ink-muted">
              {formatRecordTime(record.finishedAt)} · 关联配方「{record.recipeTitle}」
            </Text>
            <Text className="mt-4 text-sm leading-6 text-ink">
              {record.moodText}
            </Text>

            <View className="mt-4 flex-row flex-wrap items-center gap-2">
              <View className="rounded-full bg-surface px-3 py-1">
                <Text className="text-xs font-semibold text-brand">
                  {getVisibilityLabel(record)}
                </Text>
              </View>
              <View className="rounded-full bg-muted-bg px-3 py-1">
                <Text className="text-xs font-medium text-ink-muted">
                  {record.recipeCategory === 'coffee' ? '咖啡' : '酒'}
                </Text>
              </View>
            </View>

            {USE_MOCK &&
            record.visibility === 'public' &&
            record.reviewStatus === 'pending' ? (
              <Pressable
                onPress={() => void handleMockApprove()}
                className="mt-3 min-h-[38px] self-start rounded-xl border border-brand/30 bg-surface px-3 py-2 active:opacity-70"
              >
                <Text className="text-xs font-semibold text-brand">
                  [Mock 演示] 模拟审核通过并同步晒单区
                </Text>
              </Pressable>
            ) : null}
          </View>

          {statusMessage ? (
            <Text className="mt-3 text-center text-xs font-medium text-brand">
              {statusMessage}
            </Text>
          ) : null}

          {/* 底部操作区 */}
          <View className="mt-8 flex-row gap-3">
            <Pressable
              onPress={() => setIsEditing(true)}
              className="flex-1 min-h-[50px] items-center justify-center rounded-2xl bg-muted-bg px-4 py-3.5 active:opacity-70"
            >
              <Text className="text-sm font-bold text-ink">编辑记录</Text>
            </Pressable>

            <Pressable
              onPress={() => void handleToggleVisibility()}
              className="flex-1 min-h-[50px] items-center justify-center rounded-2xl bg-brand px-4 py-3.5 shadow-md elevation-4 active:opacity-70"
            >
              <Text className="text-sm font-bold text-white">
                {record.visibility === 'public' ? '设为私密' : '设为公开'}
              </Text>
            </Pressable>
          </View>

          <Pressable
            onPress={() => setDeleteModalVisible(true)}
            className="mt-3.5 min-h-[50px] items-center justify-center rounded-2xl bg-brand-soft px-4 py-3.5 active:opacity-70"
          >
            <Text className="text-sm font-bold text-brand">删除这条记录</Text>
          </Pressable>
        </ScrollView>
      </View>

      <ConfirmModal
        visible={deleteModalVisible}
        title="确认删除这条记录？"
        message="删除后该记录将立即从公开晒单区撤下，并在 24 小时内保留在制作日记回收站中可恢复。"
        confirmText="确认删除"
        cancelText="取消"
        destructive
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteModalVisible(false)}
      />
    </PhoneFrame>
  );
}
