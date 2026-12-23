import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import { appAlert } from '../../../shared/components/AppDialog';
import BankAccountForm from '../components/BankAccountForm';

const BankAccountScreen = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  const onSaved = () => {
    navigation.goBack();
    appAlert('Đã lưu tài khoản nhận tiền', 'Bấm Rút tiền lần nữa để gửi yêu cầu rút về tài khoản này.');
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <ScreenHeader title="Tài khoản nhận tiền" />
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        >
          <Text className="text-sm leading-5 text-muted-foreground font-jakarta">
            Admin chuyển khoản tiền rút vào tài khoản này. Tên chủ tài khoản nên trùng với tên trên ngân hàng.
          </Text>
          <BankAccountForm onSaved={onSaved} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 16 },
});

export default BankAccountScreen;
