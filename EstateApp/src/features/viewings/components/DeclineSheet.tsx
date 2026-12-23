import React, { useEffect, useState } from 'react';
import { Modal, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import { COLORS } from '../../../shared/theme/colors';
import { DECLINE_REASONS } from '../utils/viewingLabels';

interface DeclineSheetProps {
  visible: boolean;
  sending?: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}

const DeclineSheet = ({ visible, sending, onClose, onSubmit }: DeclineSheetProps) => {
  const insets = useSafeAreaInsets();
  const [reason, setReason] = useState('');
  const valid = reason.trim().length >= 3;

  useEffect(() => {
    if (visible) setReason('');
  }, [visible]);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose} statusBarTranslucent>
      <View className="justify-end flex-1 bg-black/40">
        <Pressable className="flex-1" onPress={onClose} />
        <View
          style={{ paddingBottom: insets.bottom + 16 }}
          className="gap-4 px-6 pt-5 bg-background rounded-t-[32px]"
        >
          <View className="flex-row items-center justify-between">
            <Text className="text-xl text-foreground font-jakarta-bold">Từ chối lịch xem</Text>
            <Pressable
              onPress={onClose}
              hitSlop={8}
              className="items-center justify-center rounded-full w-9 h-9 bg-card"
            >
              <X size={18} color={COLORS.foreground} />
            </Pressable>
          </View>

          <View className="gap-2">
            {DECLINE_REASONS.map(r => (
              <Pressable
                key={r}
                onPress={() => setReason(r)}
                className={`px-4 py-3 rounded-2xl border ${
                  reason === r ? 'bg-foreground border-foreground' : 'bg-card border-border'
                }`}
              >
                <Text
                  className={`text-sm font-jakarta-medium ${
                    reason === r ? 'text-primary-foreground' : 'text-foreground'
                  }`}
                >
                  {r}
                </Text>
              </Pressable>
            ))}
          </View>

          <TextInput
            value={reason}
            onChangeText={setReason}
            placeholder="Hoặc tự viết lý do (ít nhất 3 ký tự)"
            placeholderTextColor={COLORS.mutedForeground}
            maxLength={300}
            multiline
            className="px-4 py-3 text-sm border min-h-[72px] rounded-2xl bg-card border-border text-foreground font-jakarta"
          />

          <PrimaryButton
            title="Từ chối lịch xem"
            disabled={!valid}
            loading={sending}
            onPress={() => onSubmit(reason.trim())}
          />
        </View>
      </View>
    </Modal>
  );
};

export default DeclineSheet;
