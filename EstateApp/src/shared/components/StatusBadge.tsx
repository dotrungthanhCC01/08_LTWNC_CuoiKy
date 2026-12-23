import React from 'react';
import { Text, View } from 'react-native';

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

const TONE_CLASS: Record<Tone, { box: string; text: string; dot: string }> = {
  neutral: { box: 'bg-zinc-100', text: 'text-zinc-600', dot: 'bg-zinc-500' },
  info: { box: 'bg-sky-50', text: 'text-sky-700', dot: 'bg-sky-600' },
  success: { box: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-600' },
  warning: { box: 'bg-amber-50', text: 'text-amber-700', dot: 'bg-amber-600' },
  danger: { box: 'bg-rose-50', text: 'text-rose-700', dot: 'bg-rose-600' },
};

const StatusBadge = ({ label, tone }: { label: string; tone: Tone }) => {
  const c = TONE_CLASS[tone];
  return (
    <View className={`flex-row items-center self-start gap-1.5 px-2.5 py-1 rounded-lg ${c.box}`}>
      <View className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
      <Text className={`text-[11.5px] font-jakarta-semibold ${c.text}`}>{label}</Text>
    </View>
  );
};

export default StatusBadge;
