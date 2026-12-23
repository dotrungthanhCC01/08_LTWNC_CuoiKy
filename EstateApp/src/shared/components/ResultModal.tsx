import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { CircleAlert, CircleCheck, TriangleAlert } from 'lucide-react-native';
import PrimaryButton from './PrimaryButton';
import { COLORS } from '../theme/colors';

export type ResultTone = 'success' | 'warning' | 'error';

const TONE = {
  success: { Icon: CircleCheck, box: 'bg-emerald-50', color: COLORS.success },
  warning: { Icon: TriangleAlert, box: 'bg-amber-50', color: COLORS.warning },
  error: { Icon: CircleAlert, box: 'bg-red-50', color: COLORS.error },
} as const;

interface ResultModalProps {
  visible: boolean;
  tone?: ResultTone;
  title: string;
  message?: string;
  primaryLabel: string;
  onPrimary: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  onClose?: () => void;
}

const ResultModal = ({
  visible,
  tone = 'success',
  title,
  message,
  primaryLabel,
  onPrimary,
  secondaryLabel,
  onSecondary,
  onClose,
}: ResultModalProps) => {
  const { Icon, box, color } = TONE[tone];
  const close = onClose ?? onPrimary;

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={close}>
      <View className="items-center justify-center flex-1 px-8 bg-black/40">
        <Pressable className="absolute inset-0" onPress={close} />
        <View className="animate-fade-up w-full items-center gap-3 px-6 pt-8 pb-5 bg-background rounded-[32px]">
          <View className={`items-center justify-center w-16 h-16 rounded-full ${box}`}>
            <Icon size={32} color={color} />
          </View>
          <Text className="mt-1 text-xl text-center text-foreground font-jakarta-bold">{title}</Text>
          {message ? (
            <Text className="text-sm leading-5 text-center text-muted-foreground font-jakarta">{message}</Text>
          ) : null}
          <View className="self-stretch gap-1 mt-3">
            <PrimaryButton title={primaryLabel} onPress={onPrimary} />
            {secondaryLabel && onSecondary ? (
              <Pressable onPress={onSecondary} hitSlop={6} className="items-center py-3 active:opacity-60">
                <Text className="text-sm text-foreground font-jakarta-semibold">{secondaryLabel}</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default ResultModal;
