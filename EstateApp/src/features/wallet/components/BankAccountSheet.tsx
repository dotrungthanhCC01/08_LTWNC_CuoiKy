import React, { useState } from 'react';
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
import FormField from '../../../shared/components/FormField';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import { COLORS } from '../../../shared/theme/colors';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { useWalletStore } from '../store/useWalletStore';

interface BankAccountSheetProps {
  visible: boolean;
  onClose: () => void;
}

// Kiểm tra giống BE (UpsertBankAccountDto): tên NH 2–100 ký tự, số TK 6–19 chữ số, chủ TK 1–200 ký tự
const validate = (bankName: string, accountNumber: string, accountHolder: string) => {
  const e: Record<string, string> = {};
  if (bankName.trim().length < 2) e.bankName = 'Nhập tên ngân hàng (ít nhất 2 ký tự)';
  if (!/^\d{6,19}$/.test(accountNumber)) e.accountNumber = 'Số tài khoản gồm 6 đến 19 chữ số';
  if (!accountHolder.trim()) e.accountHolder = 'Nhập tên chủ tài khoản';
  return e;
};

// Khai / đổi tài khoản nhận tiền (PUT /users/me/bank-account). Admin chuyển tiền rút vào tài khoản này.
// BE chỉ trả 4 số cuối → mỗi lần đổi phải nhập lại đủ số tài khoản.
const BankAccountSheet = ({ visible, onClose }: BankAccountSheetProps) => {
  const insets = useSafeAreaInsets();
  const bank = useWalletStore(s => s.bank);
  const saveBank = useWalletStore(s => s.saveBank);
  const [bankName, setBankName] = useState(bank?.bankName ?? '');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountHolder, setAccountHolder] = useState(bank?.accountHolder ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    const e = validate(bankName, accountNumber, accountHolder);
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    setFormError(null);
    try {
      await saveBank({
        bankName: bankName.trim(),
        accountNumber,
        accountHolder: accountHolder.trim().toUpperCase(),
      });
      setAccountNumber('');
      onClose();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable className="flex-1" style={styles.backdrop} onPress={onClose} />
        <View className="px-5 pt-5 bg-background rounded-t-[32px]" style={{ paddingBottom: insets.bottom + 20 }}>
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
            Admin chuyển khoản tiền rút vào tài khoản này. Tên chủ tài khoản nên trùng với tên trên ngân hàng.
          </Text>

          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.form}>
            <FormField
              label="Ngân hàng"
              placeholder="Vietcombank"
              value={bankName}
              onChangeText={setBankName}
              error={errors.bankName}
            />
            <FormField
              label="Số tài khoản"
              placeholder={bank ? `Nhập lại đủ số (hiện tại •• ${bank.accountLast4})` : '0123456789'}
              keyboardType="number-pad"
              value={accountNumber}
              onChangeText={v => setAccountNumber(v.replace(/\D/g, ''))}
              maxLength={19}
              error={errors.accountNumber}
            />
            <FormField
              label="Chủ tài khoản"
              placeholder="NGUYEN VAN A"
              autoCapitalize="characters"
              value={accountHolder}
              onChangeText={setAccountHolder}
              error={errors.accountHolder}
            />
            {formError ? (
              <Text className="px-4 py-3 text-sm rounded-2xl text-destructive bg-red-50 font-jakarta-medium">
                {formError}
              </Text>
            ) : null}
            <PrimaryButton title="Lưu tài khoản" loading={saving} onPress={submit} />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { backgroundColor: 'rgba(0, 0, 0, 0.35)' },
  form: { gap: 16 },
});

export default BankAccountSheet;
