import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ChevronLeft } from 'lucide-react-native';
import AppLogo from '../../../shared/components/AppLogo';
import Reveal from '../../../shared/components/Reveal';
import { COLORS } from '../../../shared/theme/colors';

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  // Ẩn nút quay lại (vd: màn Đăng nhập là gốc của stack)
  hideBack?: boolean;
  // Nút góc phải (vd: "Bỏ qua")
  headerRight?: React.ReactNode;
  // Dòng chân trang cố định dưới đáy (vd: "Chưa có tài khoản? Đăng ký")
  footer?: React.ReactNode;
  children: React.ReactNode;
}

// Khung chung cho mọi màn auth: nền sáng như web, logo giữa, tiêu đề + mô tả,
// tự đẩy nội dung lên khi bàn phím mở và cuộn được khi màn hình thấp.
const AuthLayout = ({
  title,
  subtitle,
  hideBack,
  headerRight,
  footer,
  children,
}: AuthLayoutProps) => {
  const navigation = useNavigation();
  const showBack = !hideBack && navigation.canGoBack();

  return (
    <SafeAreaView className="flex-1 bg-background">
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Thanh trên: nút quay lại bên trái, nút phụ bên phải */}
        <View className="flex-row items-center justify-between h-12 px-5">
          {showBack ? (
            <Pressable
              onPress={navigation.goBack}
              hitSlop={10}
              className="items-center justify-center w-10 h-10 rounded-full bg-card"
            >
              <ChevronLeft size={22} color={COLORS.foreground} />
            </Pressable>
          ) : (
            <View />
          )}
          {headerRight}
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Reveal className="items-center gap-3 mb-8">
            <AppLogo size="lg" />
            <Text className="mt-3 text-3xl text-center text-foreground font-jakarta-bold">
              {title}
            </Text>
            {subtitle ? (
              <Text className="px-4 text-base leading-6 text-center text-muted-foreground font-jakarta">
                {subtitle}
              </Text>
            ) : null}
          </Reveal>

          {children}

          {footer ? <View className="pt-8 mt-auto">{footer}</View> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 24 },
});

export default AuthLayout;
