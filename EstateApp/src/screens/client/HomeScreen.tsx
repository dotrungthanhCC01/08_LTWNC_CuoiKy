import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  StyleSheet,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { Bell, Search, SlidersHorizontal } from 'lucide-react-native';

import {
  getPopularEstates,
  getRecommendedEstates,
} from '../../utils/estateFilters';
import CardProperty from '../../components/CardProperty';
import CardFlatList from '../../components/CardFlatList';
import { getTabBarSpace } from '../../constants/layout';

// Tab "Home" — Thành – Module 1
export const HomeScreen: React.FC = () => {
  const [selected, setSelected] = useState<'buy' | 'rent'>('rent');

  const insets = useSafeAreaInsets();
  // Danh mục lọc đã chuyển sang data/filters.ts (estateFilterOptions).
  // Bật lại thanh lọc: import ItemFilter + estateFilterOptions rồi bỏ comment bên dưới
  // const currentFilterSelected = estateFilterOptions[selected];

  return (
    <SafeAreaView className="w-full  bg-[#EDEAEB] flex-1" edges={['top']}>
      {/* Header */}
      <View className="flex flex-row items-center justify-between w-full px-4 py-1">
        <View className="flex flex-row items-center justify-center gap-2">
          <Image
            resizeMode="cover"
            className="w-[50px] h-[50px] rounded-full"
            source={require('../../../assets/avt.jpg')}
          />
          <View className="flex flex-col items-start justify-center ">
            <Text className="text-[#D4D1D2] text font-momo ">
              Chao buoi sang,
            </Text>
            <Text className="text-[#9F9D9E] text-lg font-semibold">
              Sarah Johnson
            </Text>
          </View>
        </View>
        <View className="p-3 bg-[#F6F5F8] rounded-xl">
          <Bell size={20} color={'black'} />
        </View>
      </View>
      {/* search bar */}
      <View className="flex flex-row items-center justify-center w-full gap-3 px-4 py-1 mt-8">
        <View className="flex flex-row items-center justify-start  gap-2 px-4 py-1 bg-[#F6F5F8] rounded-xl flex-1">
          <Search size={22} />
          <TextInput placeholder="Tim kiem can ho cua ban..." className="" />
        </View>
        <View className="p-4 bg-black rounded-xl">
          <SlidersHorizontal size={20} color={'white'} />
        </View>
      </View>
      {/* buy & rent slider */}
      <View className=" mx-3  flex-row items-center rounded-full bg-[#F6F5F8] p-1 mt-5">
        {/* Mua */}
        <TouchableOpacity
          onPress={() => setSelected('buy')}
          activeOpacity={0.8}
          className={`flex-1 items-center justify-center rounded-full py-3 ${
            selected === 'buy' ? 'bg-black' : 'bg-transparent'
          }`}
        >
          <Text
            className={`text-base font-semibold ${
              selected === 'buy' ? 'text-white' : 'text-gray-500'
            }`}
          >
            Mua
          </Text>
        </TouchableOpacity>

        {/* Thuê */}
        <TouchableOpacity
          onPress={() => setSelected('rent')}
          activeOpacity={0.8}
          className={`flex-1 items-center justify-center rounded-full py-3 ${
            selected === 'rent' ? 'bg-black' : 'bg-transparent'
          }`}
        >
          <Text
            className={`text-base font-semibold ${
              selected === 'rent' ? 'text-white' : 'text-gray-500'
            }`}
          >
            Thuê
          </Text>
        </TouchableOpacity>
      </View>
      {/* Filter scroll */}
      {/* <ScrollView
        horizontal
        className="flex-grow-0 mx-4 mt-5"
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          alignItems: 'center',
          gap: 12,
        }}
      >
        {currentFilterSelected.map(item => (
          <ItemFilter key={item.id} text={item.title} icon={item.icon} />
        ))}
      </ScrollView> */}
      {/* Main */}
      {/* View bọc ngoài lo bo góc + cắt nội dung (ScrollView tự bo góc sẽ không cắt được khi cuộn trên Android) */}
      <View className="flex-1 mt-5 overflow-hidden bg-white rounded-t-3xl">
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.mainContent,
            // chừa chỗ cho thanh tab
            { paddingBottom: getTabBarSpace(insets.bottom) },
          ]}
        >
          {/* recommend 4 u */}
          <View className="flex flex-row items-center justify-between">
            <Text className="text-xl font-jakarta-semibold">Goi y cho ban</Text>
            <Text className="text-md text-[#D4D4D4]">Xem Tat Ca</Text>
          </View>
          <ScrollView
            className="flex-grow-0 -mx-5"
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.recommendList}
          >
            {getRecommendedEstates().map(item => (
              <CardProperty key={item.id} estate={item} />
            ))}
          </ScrollView>
          {/* popular  */}
          <View className="flex flex-row items-center justify-between mt-5">
            <Text className="text-xl font-jakarta-semibold">Phổ biến nhất</Text>
            <Text className="text-md text-[#D4D4D4]">Xem Tất Cả</Text>
          </View>
          {/* Dùng map thay FlatList: FlatList dọc nằm trong ScrollView dọc sẽ bị
              React Native báo lỗi "VirtualizedLists should never be nested" */}
          <View className="-mx-5" style={styles.popularList}>
            {getPopularEstates().map(item => (
              <CardFlatList key={item.id} estate={item} />
            ))}
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  mainContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  recommendList: {
    gap: 10, // khoảng cách giữa các card (phải đặt ở đây, không phải className)
    paddingHorizontal: 10, // chừa chỗ cho bóng 2 bên, bù lại -mx-5
    paddingVertical: 16, // chừa chỗ cho bóng trên/dưới khỏi bị cắt
  },
  popularList: {
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 16,
  },
});
