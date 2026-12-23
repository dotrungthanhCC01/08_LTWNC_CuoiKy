import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { COLORS } from '../../../shared/theme/colors';
import BankAccountForm from './BankAccountForm';

interface BankAccountSheetProps {
  visible: boolean;
  onClose: () => void;
}

const BankAccountSheet = ({ visible, onClose }: BankAccountSheetProps) => {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        className="flex-1"
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable className="flex-1" onPress={onClose} />
        <View className="px-5 pt-5 bg-background" style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-xl text-foreground font-jakarta-bold">Tài khoản nhận tiền</Text>
            <Pressable
              onPress={onClose}
              hitSlop={8}
              accessibilityLabel="Đóng"
              className="items-center justify-center w-10 h-10 rounded-full bg-card"
            >
              <X size={20} color={COLORS.foreground} />
            </Pressable>
          </View>
          <Text className="mb-4 text-sm leading-5 text-muted-foreground font-jakarta">
            Admin chuyển khoản tiền vào tài khoản này. Tên chủ tài khoản nên trùng với tên trên ngân hàng.
          </Text>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.form}>
            <BankAccountForm onSaved={onClose} />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { backgroundColor: 'rgba(0, 0, 0, 0.35)' },
  form: { gap: 16 },
  sheet: { borderTopLeftRadius: 32, borderTopRightRadius: 32, overflow: 'hidden' },
});

export default BankAccountSheet;
