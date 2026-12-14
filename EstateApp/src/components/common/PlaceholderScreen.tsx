import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { ChevronRight, LucideIcon } from 'lucide-react-native';
import ScreenHeader from './ScreenHeader';
import PressScale from './PressScale';
import { COLORS } from '../../constants/colors';
import { getTabBarSpace } from '../../constants/layout';

export type PlaceholderLink = {
  label: string;
  onPress: () => void;
};

interface PlaceholderScreenProps {
  title: string;
  icon: LucideIcon;
  // Chức năng của màn (lấy từ bảng phân công)
  description: string;
  // Người phụ trách, vd "Thành – Module 1"
  owner: string;
  // Nút đi tới màn kế tiếp trong luồng, để bấm thử điều hướng
  links?: PlaceholderLink[];
  // Màn nằm trong tab: ẩn nút quay lại + chừa chỗ cho thanh tab nổi
  inTab?: boolean;
}

// ⚠️ KHUNG TẠM cho màn chưa code. Người phụ trách thay <PlaceholderScreen ... />
// bằng giao diện thật, GIỮ NGUYÊN tên component (route đã khai báo sẵn trong navigation).
const PlaceholderScreen = ({
  title,
  icon: Icon,
  description,
  owner,
  links = [],
  inTab,
}: PlaceholderScreenProps) => {
  const insets = useSafeAreaInsets();
  const bottomSpace = inTab ? getTabBarSpace(insets.bottom) : insets.bottom + 24;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScreenHeader title={title} showBack={inTab ? false : undefined} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: bottomSpace }]}
      >
        <View className="items-center gap-3 p-6 bg-white rounded-3xl" style={styles.card}>
          <View className="items-center justify-center w-16 h-16 bg-[#F6F5F8] rounded-2xl">
            <Icon size={30} color={COLORS.dark} />
          </View>
          <Text className="text-lg text-center text-[#1B181C] font-jakarta-semibold">
            {title}
          </Text>
          <Text className="text-sm leading-5 text-center text-[#8A8A8A] font-jakarta">
            {description}
          </Text>
          <View className="px-3 py-1.5 bg-[#F6F5F8] rounded-full">
            <Text className="text-xs text-gray-700 font-jakarta-medium">
              Phụ trách: {owner}
            </Text>
          </View>
        </View>

        {links.map(link => (
          <PressScale
            key={link.label}
            onPress={link.onPress}
            className="flex-row items-center justify-between px-5 py-4 bg-white rounded-2xl"
          >
            <Text className="text-base text-[#1B181C] font-jakarta-medium">
              {link.label}
            </Text>
            <ChevronRight size={20} color={COLORS.iconIdle} />
          </PressScale>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 12,
  },
  card: {
    boxShadow: '0px 4px 16px rgba(0, 0, 0, 0.06)',
  },
});

export default PlaceholderScreen;
