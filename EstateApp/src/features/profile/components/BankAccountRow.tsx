import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChevronRight, Landmark } from 'lucide-react-native';
import { COLORS } from '../../../shared/theme/colors';
import BankAccountSheet from '../../wallet/components/BankAccountSheet';
import { useWalletStore } from '../../wallet/store/useWalletStore';

const BankAccountRow = ({ hint }: { hint: string }) => {
  const bank = useWalletStore(s => s.bank);
  const loadBank = useWalletStore(s => s.loadBank);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (bank === undefined) loadBank();
  }, [bank, loadBank]);

  return (
    <>
      <Pressable onPress={() => setOpen(true)} className="active:opacity-60">
        <View className="flex-row items-center gap-3 py-3">
          <View className="items-center justify-center w-10 h-10 rounded-full bg-secondary">
            <Landmark size={18} color={COLORS.foreground} />
          </View>
          <View className="flex-1 gap-0.5">
            {bank ? (
              <>
                <Text numberOfLines={1} className="text-[15px] text-foreground font-jakarta-semibold">
                  {bank.bankName}
                </Text>
                <Text className="text-sm tracking-wider text-foreground font-jakarta-medium">
                  •••• •••• {bank.accountLast4}
                </Text>
                <Text numberOfLines={1} className="text-xs text-muted-foreground font-jakarta">
                  {bank.accountHolder}
                </Text>
              </>
            ) : (
              <>
                <Text className="text-[15px] text-foreground font-jakarta-semibold">
                  {bank === null ? 'Chưa khai báo tài khoản' : 'Đang tải…'}
                </Text>
                <Text className="text-xs text-muted-foreground font-jakarta">{hint}</Text>
              </>
            )}
          </View>
          <Text className="text-sm text-foreground font-jakarta-semibold">
            {bank ? 'Đổi' : 'Thêm'}
          </Text>
          <ChevronRight size={18} color={COLORS.iconIdle} />
        </View>
      </Pressable>
      {open ? <BankAccountSheet visible onClose={() => setOpen(false)} /> : null}
    </>
  );
};

export default BankAccountRow;
