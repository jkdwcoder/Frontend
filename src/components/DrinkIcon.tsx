import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, Line, Path, Rect } from 'react-native-svg';
import type { IconKey } from '@/types/models';

interface DrinkIconProps {
  iconKey: IconKey;
  size?: number;
}

const BG_MAP: Record<IconKey, string> = {
  bean: '#FDE6A8',
  cold_brew: '#FDE6CC',
  espresso: '#FDE8D7',
  americano: '#F3ECE6',
  latte: '#FEF0D7',
  cappuccino: '#FDE8D0',
  flat_white: '#FCE2C4',
  macchiato: '#E3F3EA',
  mocha: '#DCEBFF',
  fruit_coffee: '#FFF0C7',
  vodka: '#DCEEFF',
  gin: '#FDF0D5',
  rum: '#FDECC8',
  tequila: '#DFF4E8',
  whiskey: '#FCE4CC',
  brandy: '#EFE9F8',
  water_glass: '#E6F2FA',
  jar: '#F5EFE6',
};

function SmileFace({ cx = 32, cy = 36 }: { cx?: number; cy?: number }) {
  return (
    <>
      <Circle cx={cx - 6} cy={cy - 1} r={2.2} fill="#1F1A17" />
      <Circle cx={cx + 6} cy={cy - 1} r={2.2} fill="#1F1A17" />
      <Path
        d={`M ${cx - 3.5} ${cy + 3.5} Q ${cx} ${cy + 7} ${cx + 3.5} ${cy + 3.5}`}
        stroke="#1F1A17"
        strokeWidth={2}
        strokeLinecap="round"
        fill="none"
      />
    </>
  );
}

export function DrinkIcon({ iconKey, size = 56 }: DrinkIconProps) {
  const bg = BG_MAP[iconKey] ?? '#FDE6A8';
  const radius = Math.round(size * 0.24);

  const renderGlyph = () => {
    switch (iconKey) {
      case 'bean':
        return (
          <>
            <Circle cx={32} cy={32} r={22} fill="#A96E3D" stroke="#5A371C" strokeWidth={2.2} />
            <Path
              d="M 32 10 Q 28 32 32 54"
              stroke="#7A4B26"
              strokeWidth={2.2}
              fill="none"
            />
            <Path
              d="M 19 20 Q 23 15 28 14"
              stroke="#FFFFFF"
              strokeWidth={2.5}
              strokeLinecap="round"
              opacity={0.7}
              fill="none"
            />
            <SmileFace cx={32} cy={33} />
          </>
        );
      case 'espresso':
      case 'cold_brew':
        return (
          <>
            <Path
              d="M 18 20 L 46 20 L 43 48 Q 42 52 38 52 L 26 52 Q 22 52 21 48 Z"
              fill="#5B341C"
              stroke="#1F1A17"
              strokeWidth={2.2}
            />
            <Ellipse cx={32} cy={20} rx={14} ry={4} fill="#C68B59" stroke="#1F1A17" strokeWidth={2} />
            <Circle cx={47} cy={14} r={2.2} fill="#E8A252" />
            <SmileFace cx={32} cy={37} />
          </>
        );
      case 'americano':
        return (
          <>
            <Rect x={16} y={16} width={28} height={34} rx={5} fill="#4D2C19" stroke="#1F1A17" strokeWidth={2.2} />
            <Path d="M 44 22 Q 52 22 52 31 Q 52 40 44 40" stroke="#1F1A17" strokeWidth={2.2} fill="none" />
            <Rect x={20} y={19} width={7} height={7} rx={2} fill="#FFFFFF" opacity={0.9} />
            <Rect x={30} y={19} width={7} height={7} rx={2} fill="#FFFFFF" opacity={0.9} />
            <SmileFace cx={30} cy={36} />
          </>
        );
      case 'latte':
        return (
          <>
            <Path
              d="M 20 14 L 44 14 L 41 50 Q 41 53 37 53 L 27 53 Q 23 53 23 50 Z"
              fill="#D49A6A"
              stroke="#1F1A17"
              strokeWidth={2.2}
            />
            <Path d="M 21 24 L 43 24 L 42 36 L 22 36 Z" fill="#FFF7EB" />
            <Ellipse cx={32} cy={14} rx={12} ry={3.2} fill="#F5D3A8" stroke="#1F1A17" strokeWidth={1.8} />
            <SmileFace cx={32} cy={33} />
          </>
        );
      case 'cappuccino':
        return (
          <>
            <Path
              d="M 16 24 L 44 24 Q 44 48 30 48 Q 16 48 16 24 Z"
              fill="#FFFDF9"
              stroke="#1F1A17"
              strokeWidth={2.2}
            />
            <Path d="M 44 28 Q 51 28 51 35 Q 51 41 43 41" stroke="#1F1A17" strokeWidth={2.2} fill="none" />
            <Path d="M 18 24 Q 30 13 42 24 Z" fill="#F2C89B" stroke="#1F1A17" strokeWidth={2} />
            <SmileFace cx={30} cy={35} />
          </>
        );
      case 'flat_white':
        return (
          <>
            <Path
              d="M 15 24 L 45 24 L 43 42 Q 42 49 30 49 Q 18 49 17 42 Z"
              fill="#E59B56"
              stroke="#1F1A17"
              strokeWidth={2.2}
            />
            <Path d="M 44 28 Q 52 28 52 35 Q 52 42 43 42" stroke="#1F1A17" strokeWidth={2.2} fill="none" />
            <Ellipse cx={30} cy={24} rx={15} ry={4.5} fill="#FCE3C2" stroke="#1F1A17" strokeWidth={2} />
            <SmileFace cx={30} cy={37} />
          </>
        );
      case 'macchiato':
        return (
          <>
            <Path
              d="M 19 18 L 45 18 L 42 50 Q 41 53 38 53 L 26 53 Q 23 53 22 50 Z"
              fill="#7A4924"
              stroke="#1F1A17"
              strokeWidth={2.2}
            />
            <Path d="M 21 18 Q 32 10 43 18 Z" fill="#FFFFFF" stroke="#1F1A17" strokeWidth={2} />
            <SmileFace cx={32} cy={36} />
          </>
        );
      case 'mocha':
        return (
          <>
            <Path
              d="M 18 24 L 44 24 L 42 49 Q 41 52 37 52 L 25 52 Q 21 52 20 49 Z"
              fill="#6D3F22"
              stroke="#1F1A17"
              strokeWidth={2.2}
            />
            <Path d="M 44 28 Q 51 28 51 36 Q 51 43 43 43" stroke="#1F1A17" strokeWidth={2.2} fill="none" />
            <Path d="M 19 24 Q 31 11 43 24 Z" fill="#FFFDF9" stroke="#1F1A17" strokeWidth={2} />
            <SmileFace cx={31} cy={38} />
          </>
        );
      case 'fruit_coffee':
        return (
          <>
            <Line x1={37} y1={10} x2={34} y2={20} stroke="#E44214" strokeWidth={3} strokeLinecap="round" />
            <Path
              d="M 20 20 L 44 20 L 41 51 Q 41 53 37 53 L 27 53 Q 23 53 23 51 Z"
              fill="#F2A949"
              stroke="#1F1A17"
              strokeWidth={2.2}
            />
            <Path d="M 19 20 Q 32 11 45 20 Z" fill="#FFE0A3" stroke="#1F1A17" strokeWidth={2} />
            <SmileFace cx={32} cy={37} />
          </>
        );
      case 'vodka':
        return (
          <>
            <Rect x={27} y={10} width={10} height={8} rx={2} fill="#C62828" stroke="#1F1A17" strokeWidth={2} />
            <Path
              d="M 27 18 L 37 18 L 43 27 L 43 52 Q 43 54 40 54 L 24 54 Q 21 54 21 52 L 21 27 Z"
              fill="#E3F2FD"
              stroke="#1F1A17"
              strokeWidth={2.2}
            />
            <Rect x={23} y={32} width={18} height={15} rx={3} fill="#FFFFFF" />
            <SmileFace cx={32} cy={39} />
          </>
        );
      case 'gin':
        return (
          <>
            <Rect x={27} y={10} width={10} height={7} rx={2} fill="#2E7D6B" stroke="#1F1A17" strokeWidth={2} />
            <Path
              d="M 27 17 L 37 17 L 43 26 L 43 52 Q 43 54 40 54 L 24 54 Q 21 54 21 52 L 21 26 Z"
              fill="#CBEAE2"
              stroke="#1F1A17"
              strokeWidth={2.2}
            />
            <Rect x={24} y={29} width={16} height={18} rx={3} fill="#FFFDF9" />
            <SmileFace cx={32} cy={38} />
          </>
        );
      case 'rum':
        return (
          <>
            <Rect x={27} y={10} width={10} height={7} rx={2} fill="#8D4E2A" stroke="#1F1A17" strokeWidth={2} />
            <Path
              d="M 27 17 L 37 17 L 44 30 L 44 52 Q 44 54 40 54 L 24 54 Q 20 54 20 52 L 20 30 Z"
              fill="#F3B845"
              stroke="#1F1A17"
              strokeWidth={2.2}
            />
            <Rect x={24} y={33} width={16} height={14} rx={3} fill="#FFF4D6" />
            <SmileFace cx={32} cy={40} />
          </>
        );
      case 'tequila':
        return (
          <>
            <Path d="M 32 10 L 26 24 L 38 24 Z" fill="#2E9D76" stroke="#1F1A17" strokeWidth={1.8} />
            <Path d="M 22 14 L 28 24 L 20 24 Z" fill="#3AB086" stroke="#1F1A17" strokeWidth={1.8} />
            <Path d="M 42 14 L 36 24 L 44 24 Z" fill="#3AB086" stroke="#1F1A17" strokeWidth={1.8} />
            <Path
              d="M 22 24 L 42 24 L 40 52 L 24 52 Z"
              fill="#F6B846"
              stroke="#1F1A17"
              strokeWidth={2.2}
            />
            <SmileFace cx={32} cy={39} />
          </>
        );
      case 'whiskey':
        return (
          <>
            <Path
              d="M 16 18 L 48 18 L 45 50 Q 45 53 41 53 L 23 53 Q 19 53 19 50 Z"
              fill="#D9822B"
              stroke="#1F1A17"
              strokeWidth={2.2}
            />
            <Rect x={20} y={22} width={9} height={8} rx={2} fill="#FFF3DC" opacity={0.9} />
            <Rect x={34} y={22} width={9} height={8} rx={2} fill="#FFF3DC" opacity={0.9} />
            <SmileFace cx={32} cy={39} />
          </>
        );
      case 'brandy':
        return (
          <>
            <Path
              d="M 20 18 L 44 18 Q 48 40 32 42 Q 16 40 20 18 Z"
              fill="#D8B6E8"
              stroke="#1F1A17"
              strokeWidth={2.2}
            />
            <Line x1={32} y1={42} x2={32} y2={52} stroke="#1F1A17" strokeWidth={2.4} />
            <Line x1={23} y1={52} x2={41} y2={52} stroke="#1F1A17" strokeWidth={2.4} strokeLinecap="round" />
            <SmileFace cx={32} cy={31} />
          </>
        );
      case 'water_glass':
        return (
          <>
            <Path
              d="M 20 15 L 44 15 L 41 51 L 23 51 Z"
              fill="#D4ECFA"
              stroke="#1F1A17"
              strokeWidth={2.2}
            />
            <SmileFace cx={32} cy={34} />
          </>
        );
      case 'jar':
      default:
        return (
          <>
            <Path
              d="M 26 14 L 38 14 L 38 22 L 46 46 Q 47 51 42 51 L 22 51 Q 17 51 18 46 L 26 22 Z"
              fill="#FFFDF9"
              stroke="#1F1A17"
              strokeWidth={2.2}
            />
            <SmileFace cx={32} cy={39} />
          </>
        );
    }
  };

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      <Svg width={size * 0.88} height={size * 0.88} viewBox="0 0 64 64">
        {renderGlyph()}
      </Svg>
    </View>
  );
}
