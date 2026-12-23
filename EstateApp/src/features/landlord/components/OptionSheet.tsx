import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Search, X } from 'lucide-react-native';
import { COLORS } from '../../../shared/theme/colors';

export type Option = { id: string; name: string };

interface OptionSheetProps {
  visible: boolean;
  title: string;
  options: Option[];
  selectedId?: string;
  loading?: boolean;
  onClose: () => void;
  onSelect: (o: Option) => void;
}

// Bỏ dấu để tìm "ha noi" ra "Hà Nội"
const plain = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase();

// Hộp chọn 1 mục từ dưới lên, có ô tìm (tỉnh / thành, quận / huyện)
const OptionSheet = ({
  visible,
  title,
  options,
  selectedId,
  loading,
  onClose,
  onSelect,
}: OptionSheetProps) => {
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState('');
  const shown = useMemo(() => {
    const term = plain(q.trim());
    return term ? options.filter(o => plain(o.name).includes(term)) : options;
  }, [options, q]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable className="flex-1" style={styles.backdrop} onPress={onClose} />
      <View
        className="px-5 pt-5 bg-background rounded-t-[32px]"
        style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}
      >
        <View className="flex-row items-center justify-between mb-3">
          <Text className="text-xl text-foreground font-jakarta-bold">
            {title}
          </Text>
          <Pressable
            onPress={onClose}
            hitSlop={8}
            accessibilityLabel="Đóng"
            className="items-center justify-center w-10 h-10 rounded-full bg-card"
          >
            <X size={20} color={COLORS.foreground} />
          </Pressable>
        </View>
        <View className="flex-row items-center gap-3 px-4 mb-3 rounded-full h-12 bg-card">
          <Search size={18} color={COLORS.mutedForeground} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Tìm…"
            placeholderTextColor={COLORS.placeholder}
            className="flex-1 text-base text-foreground font-jakarta"
          />
        </View>
        <FlatList
          data={shown}
          keyExtractor={o => o.id}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <Text className="py-8 text-sm text-center text-muted-foreground font-jakarta">
              {loading ? 'Đang tải…' : 'Không có mục nào'}
            </Text>
          }
          renderItem={({ item, index }) => {
            const on = item.id === selectedId;
            return (
              <Pressable
                onPress={() => {
                  onSelect(item);
                  setQ('');
                  onClose();
                }}
                className={`flex-row items-center justify-between py-3.5 px-1 active:opacity-70 ${
                  index > 0 ? 'border-t border-border' : ''
                }`}
              >
                <Text
                  className={`text-base text-foreground ${
                    on ? 'font-jakarta-semibold' : 'font-jakarta'
                  }`}
                >
                  {item.name}
                </Text>
                {on ? <Check size={18} color={COLORS.foreground} /> : null}
              </Pressable>
            );
          }}
        />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { backgroundColor: 'rgba(0, 0, 0, 0.35)' },
  sheet: { maxHeight: '75%' },
});

export default OptionSheet;
