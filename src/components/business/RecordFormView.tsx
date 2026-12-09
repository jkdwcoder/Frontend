import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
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
import { DrinkIcon } from '@/components/DrinkIcon';
import type { DrinkCategory, IconKey, Visibility } from '@/types/models';

const MAX_MOOD_LEN = 200;
const MAX_IMAGES = 6;

const PRESET_GALLERY: Array<{ id: string; label: string; iconKey: IconKey }> = [
  { id: 'mock://latte-art', label: '拿铁拉花', iconKey: 'latte' },
  { id: 'mock://cold-brew', label: '冰冷萃', iconKey: 'cold_brew' },
  { id: 'mock://gin-tonic', label: '金汤力', iconKey: 'gin' },
  { id: 'mock://mocha', label: '巧克力摩卡', iconKey: 'mocha' },
];

interface RecordFormViewProps {
  mode: 'create' | 'edit';
  recipeTitle: string;
  recipeCategory: DrinkCategory;
  timeLabel: string;
  initialMood?: string;
  initialImages?: string[];
  initialVisibility?: Visibility;
  submitting?: boolean;
  onSubmit: (data: {
    moodText: string;
    images: string[];
    visibility: Visibility;
  }) => void;
  onCancel: () => void;
}

/**
 * P-06 制作记录表单（新增态与编辑态共用，严格遵循 KeyboardAvoidingView 与双端阴影规范）
 */
export function RecordFormView({
  mode,
  recipeTitle,
  recipeCategory,
  timeLabel,
  initialMood = '',
  initialImages = ['mock://latte-art'],
  initialVisibility = 'private',
  submitting = false,
  onSubmit,
  onCancel,
}: RecordFormViewProps) {
  const [moodText, setMoodText] = useState(initialMood);
  const [images, setImages] = useState<string[]>(initialImages);
  const [visibility, setVisibility] = useState<Visibility>(initialVisibility);
  const [tipError, setTipError] = useState<string | null>(null);

  const handleAddPresetPhoto = (uri: string) => {
    setTipError(null);
    if (images.length >= MAX_IMAGES) {
      setTipError('单条记录最多添加 6 张成品图');
      return;
    }
    setImages((prev) => [...prev, uri]);
  };

  const handleRemovePhoto = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = () => {
    if (Platform.OS !== 'web') Keyboard.dismiss();
    const cleaned = moodText.trim();
    if (!cleaned) {
      setTipError('请写一句此刻的制作感受（最多 200 字）');
      return;
    }
    onSubmit({ moodText: cleaned, images, visibility });
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-canvas"
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 32 }}
        className="px-5 pt-3"
      >
        <Pressable
          onPress={() => {
            if (Platform.OS !== 'web') Keyboard.dismiss();
          }}
        >
          {/* 顶部标题 */}
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center">
              <Pressable
                onPress={onCancel}
                accessibilityLabel="返回"
                className="min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl bg-muted-bg active:opacity-70"
              >
                <Ionicons name="chevron-back" size={22} color="#1F1A17" />
              </Pressable>
              <Text className="ml-4 text-xl font-extrabold text-ink">
                {mode === 'create' ? '记录本次制作' : '编辑制作记录'}
              </Text>
            </View>
          </View>

          {/* 关联配方摘要 */}
          <View className="mt-5 rounded-3xl bg-cream p-4 shadow-sm elevation-2">
            <Text className="text-lg font-extrabold text-ink">{recipeTitle}</Text>
            <Text className="mt-1 text-xs text-ink-muted">
              {timeLabel} · 关联配方「{recipeTitle}」·{' '}
              {recipeCategory === 'coffee' ? '咖啡' : '酒'}
            </Text>
          </View>

          {/* 成品图（最多 6 张） */}
          <View className="mt-6">
            <View className="mb-2.5 flex-row items-center justify-between">
              <Text className="text-sm font-bold text-ink">
                成品图（{images.length}/{MAX_IMAGES}）
              </Text>
              <Text className="text-xs text-ink-muted">自动压缩至 2MB 以内</Text>
            </View>

            <View className="flex-row flex-wrap gap-2.5">
              {images.map((uri, idx) => {
                const matched = PRESET_GALLERY.find((g) => g.id === uri);
                return (
                  <View
                    key={`${uri}-${idx}`}
                    className="relative items-center rounded-2xl border border-black/5 bg-surface p-2 shadow-sm elevation-2"
                  >
                    <DrinkIcon iconKey={matched?.iconKey ?? 'latte'} size={58} />
                    <Pressable
                      onPress={() => handleRemovePhoto(idx)}
                      accessibilityLabel="移除图片"
                      className="absolute -right-1.5 -top-1.5 h-6 w-6 items-center justify-center rounded-full bg-ink active:opacity-70"
                    >
                      <Ionicons name="close" size={14} color="#FFFFFF" />
                    </Pressable>
                  </View>
                );
              })}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="mt-3"
            >
              <View className="flex-row gap-2">
                {PRESET_GALLERY.map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() => handleAddPresetPhoto(item.id)}
                    className="min-h-[40px] flex-row items-center rounded-xl bg-muted-bg px-3 py-2 active:opacity-70"
                  >
                    <Ionicons name="camera-outline" size={15} color="#6E655F" />
                    <Text className="ml-1.5 text-xs font-medium text-ink-muted">
                      + {item.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          </View>

          {/* 心情与感受 */}
          <View className="mt-6">
            <View className="mb-2 flex-row items-center justify-between">
              <Text className="text-sm font-bold text-ink">此刻心情与风味记录</Text>
              <Text className="text-xs text-ink-muted">
                {moodText.length}/{MAX_MOOD_LEN}
              </Text>
            </View>
            <View className="rounded-2xl border border-black/5 bg-surface p-3.5 shadow-sm elevation-2">
              <TextInput
                value={moodText}
                onChangeText={(t) => setMoodText(t.slice(0, MAX_MOOD_LEN))}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                placeholder="比如：早上给自己拉了朵小花，奶泡刚好绵密，下次想试试少糖版本..."
                placeholderTextColor="#9A918A"
                className="min-h-[104px] text-sm leading-6 text-ink"
              />
            </View>
          </View>

          {/* 可见范围选择（新增态显示，默认私密） */}
          {mode === 'create' ? (
            <View className="mt-6">
              <Text className="mb-2.5 text-sm font-bold text-ink">谁能看见</Text>
              <View className="flex-row gap-3">
                <Pressable
                  onPress={() => setVisibility('private')}
                  className={`flex-1 min-h-[56px] rounded-2xl border p-3.5 active:opacity-70 ${
                    visibility === 'private'
                      ? 'border-brand bg-brand-soft'
                      : 'border-black/5 bg-surface'
                  }`}
                >
                  <Text
                    className={`text-sm font-bold ${
                      visibility === 'private' ? 'text-brand' : 'text-ink'
                    }`}
                  >
                    仅自己可见
                  </Text>
                  <Text className="mt-0.5 text-[11px] text-ink-muted">
                    默认私密，保存在制作日记
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setVisibility('public')}
                  className={`flex-1 min-h-[56px] rounded-2xl border p-3.5 active:opacity-70 ${
                    visibility === 'public'
                      ? 'border-brand bg-brand-soft'
                      : 'border-black/5 bg-surface'
                  }`}
                >
                  <Text
                    className={`text-sm font-bold ${
                      visibility === 'public' ? 'text-brand' : 'text-ink'
                    }`}
                  >
                    公开晒单
                  </Text>
                  <Text className="mt-0.5 text-[11px] text-ink-muted">
                    审核通过后同步到配方晒单区
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          {tipError ? (
            <Text className="mt-3 text-xs font-medium text-red-600">{tipError}</Text>
          ) : null}

          <Pressable
            onPress={handleSave}
            disabled={submitting}
            className="mt-8 min-h-[52px] items-center justify-center rounded-full bg-brand px-6 py-3.5 shadow-md elevation-4 active:opacity-70"
          >
            <Text className="text-base font-bold text-white">
              {submitting ? '保存中...' : mode === 'create' ? '保存制作记录' : '保存修改'}
            </Text>
          </Pressable>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
