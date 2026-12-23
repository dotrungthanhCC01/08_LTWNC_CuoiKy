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
import { COLORS } from '../../../shared/theme/colors';

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  hideBack?: boolean;
  onBack?: () => void;
  headerRight?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

const AuthLayout = ({
  title,
  subtitle,
  hideBack,
  onBack,
  headerRight,
  footer,
  children,
}: AuthLayoutProps) => {
  const navigation = useNavigation();
  const showBack = !hideBack && (!!onBack || navigation.canGoBack());

  return (
    <SafeAreaView className="flex-1 bg-background">
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View className="flex-row items-center justify-between h-12 px-5">
          {showBack ? (
            <Pressable
              onPress={onBack ?? navigation.goBack}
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
          <View className="animate-fade-up items-center gap-3 mb-8">
            <AppLogo size="lg" />
            <Text className="mt-3 text-3xl text-center text-foreground font-jakarta-bold">
              {title}
            </Text>
            {subtitle ? (
              <Text className="px-4 text-base leading-6 text-center text-muted-foreground font-jakarta">
                {subtitle}
              </Text>
            ) : null}
          </View>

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
