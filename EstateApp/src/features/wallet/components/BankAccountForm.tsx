import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Landmark } from 'lucide-react-native';
import FormField from '../../../shared/components/FormField';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import { COLORS } from '../../../shared/theme/colors';
import { formErrorOf } from '../../../shared/utils/getErrorMessage';
import { useWalletStore } from '../store/useWalletStore';

const validate = (bankName: string, accountNumber: string, accountHolder: string) => {
  const e: Record<string, string> = {};
  if (bankName.trim().length < 2) e.bankName = 'Nhập tên ngân hàng (ít nhất 2 ký tự)';
  if (!/^\d{6,19}$/.test(accountNumber)) e.accountNumber = 'Số tài khoản gồm 6 đến 19 chữ số';
  if (!accountHolder.trim()) e.accountHolder = 'Nhập tên chủ tài khoản';
  return e;
};

export const CurrentBankCard = () => {
  const bank = useWalletStore(s => s.bank);
  if (!bank) return null;
  return (
    <View className="flex-row items-center gap-3 p-4 border rounded-3xl bg-card border-border">
      <View className="items-center justify-center w-10 h-10 rounded-full bg-secondary">
        <Landmark size={18} color={COLORS.foreground} />
      </View>
      <View className="flex-1 gap-0.5">
        <Text className="text-xs text-muted-foreground font-jakarta">Đang dùng</Text>
        <Text numberOfLines={1} className="text-[15px] text-foreground font-jakarta-semibold">
          {bank.bankName}
        </Text>
        <Text className="text-sm tracking-wider text-foreground font-jakarta-medium">
          •••• •••• {bank.accountLast4}
        </Text>
        <Text numberOfLines={1} className="text-xs text-muted-foreground font-jakarta">
          {bank.accountHolder}
        </Text>
      </View>
    </View>
  );
};

const BankAccountForm = ({ onSaved }: { onSaved: () => void }) => {
  const bank = useWalletStore(s => s.bank);
  const saveBank = useWalletStore(s => s.saveBank);
  const loadBank = useWalletStore(s => s.loadBank);
  const [bankName, setBankName] = useState(bank?.bankName ?? '');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountHolder, setAccountHolder] = useState(bank?.accountHolder ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (bank === undefined) loadBank();
    if (!bank) return;
    setBankName(v => v || bank.bankName);
    setAccountHolder(v => v || bank.accountHolder);
  }, [bank, loadBank]);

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
      onSaved();
    } catch (err) {
      const { fields, message } = formErrorOf(err, { bankName: 'bankName', accountNumber: 'accountNumber', accountHolder: 'accountHolder' });
      setErrors(prev => ({ ...prev, ...fields }));
      setFormError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <CurrentBankCard />
      <FormField
        label="Ngân hàng"
        placeholder="Vietcombank"
        value={bankName}
        onChangeText={setBankName}
        error={errors.bankName}
      />
      <FormField
        label={bank ? 'Số tài khoản (nhập lại đầy đủ)' : 'Số tài khoản'}
        placeholder={bank ? `Vd: …${bank.accountLast4} — hệ thống chỉ lưu 4 số cuối` : '0123456789'}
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
    </>
  );
};

export default BankAccountForm;
