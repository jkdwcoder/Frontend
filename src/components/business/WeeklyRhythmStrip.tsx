import React from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

interface WeeklyRhythmStripProps {
  activeDayIndex?: number;
  onPress: () => void;
}

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日'];

function RhythmBean({ active }: { active: boolean }) {
  return (
    <View
      className={`h-11 w-11 items-center justify-center rounded-full ${
        active ? 'bg-[#FDE6A8]' : 'bg-muted-bg/80'
      }`}
    >
      <Svg width={34} height={34} viewBox="0 0 36 36">
        <Circle
          cx={18}
          cy={18}
          r={13}
          fill={active ? '#A96E3D' : '#B5B5B5'}
          stroke={active ? '#5A371C' : '#949494'}
          strokeWidth={1.6}
        />
        <Path
          d="M 18 5 Q 16 18 18 31"
          stroke={active ? '#7A4B26' : '#9E9E9E'}
          strokeWidth={1.4}
          fill="none"
        />
        <Circle cx={14.5} cy={17} r={1.3} fill={active ? '#1F1A17' : '#666666'} />
        <Circle cx={21.5} cy={17} r={1.3} fill={active ? '#1F1A17' : '#666666'} />
        <Path
          d="M 16 20 Q 18 22 20 20"
          stroke={active ? '#1F1A17' : '#666666'}
          strokeWidth={1.3}
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
    </View>
  );
}

/**
 * P-01 七天节律条（点击进入 P-12 制作日记，对应 003 V1.0 SC-09）
 */
export function WeeklyRhythmStrip({
  activeDayIndex = 3,
  onPress,
}: WeeklyRhythmStripProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel="查看制作日记"
      className="mt-5 flex-row items-center justify-between py-2 active:opacity-70"
    >
      {WEEKDAYS.map((day, idx) => {
        const isActive = idx === activeDayIndex;
        return (
          <View key={day} className="items-center">
            <Text
              className={`mb-2 text-xs ${
                isActive ? 'font-bold text-ink' : 'text-ink-muted'
              }`}
            >
              {day}
            </Text>
            <RhythmBean active={isActive} />
            <View
              className={`mt-1.5 h-1.5 w-1.5 rounded-full ${
                isActive ? 'bg-emerald-500' : 'bg-transparent'
              }`}
            />
          </View>
        );
      })}
    </Pressable>
  );
}
