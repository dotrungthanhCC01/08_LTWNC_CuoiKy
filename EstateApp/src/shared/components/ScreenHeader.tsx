import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ChevronLeft } from 'lucide-react-native';
import { COLORS } from '../theme/colors';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  showBack?: boolean;
}

const ScreenHeader = ({
  title,
  subtitle,
  right,
  showBack,
}: ScreenHeaderProps) => {
  const navigation = useNavigation();
  const canBack = showBack ?? navigation.canGoBack();

  return (
    <View className="flex-row items-center gap-3 px-5 py-2">
      {canBack ? (
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={8}
          className="items-center justify-center w-10 h-10 bg-white rounded-full active:opacity-70"
        >
          <ChevronLeft size={24} color={COLORS.dark} />
        </Pressable>
      ) : null}

      <View className="flex-1">
        <Text
          numberOfLines={1}
          className="text-xl text-foreground font-jakarta-bold"
        >
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={1} className="text-sm text-muted-foreground font-jakarta">
            {subtitle}
          </Text>
        ) : null}
      </View>

      {right}
    </View>
  );
};

export default ScreenHeader;
