import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import StatusBadge, { Tone } from './StatusBadge';
import { COLORS } from '../theme/colors';

export type InfoRow = {
  label: string;
  value?: string | null;
  tone?: 'default' | 'danger';
};

interface InfoSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  headline?: string;
  status?: { label: string; tone: Tone };
  rows: InfoRow[];
  footer?: React.ReactNode;
}

const InfoSheet = ({ visible, onClose, title, headline, status, rows, footer }: InfoSheetProps) => {
  const insets = useSafeAreaInsets();
  const shown = rows.filter(r => r.value);
  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View className="flex-1" style={styles.backdrop}>
        <Pressable className="flex-1" onPress={onClose} />
        <View className="px-5 pt-5 bg-background" style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
          <View className="flex-row items-center justify-between mb-3">
            <Text className="flex-1 text-xl text-foreground font-jakarta-bold">{title}</Text>
            <Pressable
              onPress={onClose}
              hitSlop={8}
              accessibilityLabel="Đóng"
              className="items-center justify-center w-10 h-10 rounded-full bg-card"
            >
              <X size={20} color={COLORS.foreground} />
            </Pressable>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            {headline || status ? (
              <View className="items-center gap-2 py-2">
                {headline ? (
                  <Text className="text-[28px] leading-[34px] text-foreground font-jakarta-bold">{headline}</Text>
                ) : null}
                {status ? <StatusBadge label={status.label} tone={status.tone} /> : null}
              </View>
            ) : null}
            <View className="px-4 bg-card rounded-3xl">
              {shown.map((r, i) => (
                <View
                  key={r.label}
                  className={`flex-row justify-between gap-4 py-3.5 ${i > 0 ? 'border-t border-border' : ''}`}
                >
                  <Text className="text-sm text-muted-foreground font-jakarta">{r.label}</Text>
                  <Text
                    className={`flex-1 text-sm text-right font-jakarta-semibold ${
                      r.tone === 'danger' ? 'text-destructive' : 'text-foreground'
                    }`}
                  >
                    {r.value}
                  </Text>
                </View>
              ))}
            </View>
            {footer ? <View className="gap-2">{footer}</View> : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { backgroundColor: 'rgba(0, 0, 0, 0.35)' },
  sheet: { borderTopLeftRadius: 32, borderTopRightRadius: 32, overflow: 'hidden', maxHeight: '88%' },
  body: { gap: 14 },
});

export default InfoSheet;
