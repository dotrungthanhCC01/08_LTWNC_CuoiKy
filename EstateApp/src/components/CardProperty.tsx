import { View, Text, Image, Pressable, StyleSheet } from 'react-native';
import React from 'react';
import { Heart, LucideIcon, MapPin } from 'lucide-react-native';
import { Estate } from '../types/Properties.type';
import { useAppStore } from '../store/useAppStore';
import { formatPrice } from '../utils/formatPrice';

interface CardPropertyProps {
  estate: Estate;
}

interface TagItemProps {
  icon: LucideIcon;
  title: string;
}
const TagItem = ({ icon: Icon, title }: TagItemProps) => {
  return (
    // Tag dạng "viên thuốc": icon nhỏ + chữ nhỏ, bóng nhẹ bao quanh
    <View
      className="flex-row items-center gap-1.5 px-3 py-1.5 bg-white rounded-full"
      style={styles.tagShadow}
    >
      <Icon size={14} color="#374151" />
      <Text className="text-xs text-gray-700 font-jakarta-medium">{title}</Text>
    </View>
  );
};

const CardProperty = ({ estate }: CardPropertyProps) => {
  // Lấy trực tiếp từ store, không cần cha truyền xuống / con báo ngược lên
  const isFavorite = useAppStore(state => state.favorites.includes(estate.id));
  const toggleFavorite = useAppStore(state => state.toggleFavorite);

  return (
    // Bỏ overflow-hidden (nó cắt mất bóng). boxShadow: bóng đều 4 phía, chạy cả iOS lẫn Android
    <View
      // Bỏ justify-center: nội dung luôn bắt đầu từ trên, ảnh các card thẳng hàng
      className="flex flex-col bg-white p-1.5 rounded-3xl w-[370px]"
      style={styles.cardShadow}
    >
      <Image
        resizeMode="cover"
        source={estate.image}
        width={1000}
        height={1000}
        className="w-full h-[200px] rounded-3xl relative"
      />
      {/*state and like button*/}
      <View className="absolute top-[15px] flex-row items-center justify-between mx-3.5 left-0 right-0">
        <View className="bg-white/80 backdrop-blur-md shadow-sm px-3 py-2.5 rounded-3xl">
          <Text>{estate.transaction}</Text>
        </View>
        <Pressable
          onPress={() => toggleFavorite(estate.id)}
          className="p-3 rounded-full shadow-sm bg-white/80 backdrop-blur-md"
        >
          <Heart
            size={22}
            color={isFavorite ? '#EF4444' : '#111827'}
            fill={isFavorite ? '#EF4444' : 'transparent'}
          />
        </Pressable>
      </View>
      <View className="flex flex-row items-center justify-between gap-3 px-1.5 mt-5">
        {/* flex-1: chiếm phần rộng còn lại, chữ dài tự xuống dòng; numberOfLines={2}: tối đa 2 dòng, dư thì "…" */}
        <Text
          numberOfLines={2}
          className="flex-1 text-xl font-jakarta-semibold"
        >
          {estate.title}
        </Text>
        {/* shrink-0: giá không bao giờ bị bóp/xuống dòng */}
        <Text className="text-xl font-semibold shrink-0">
          {formatPrice(estate.price)}
        </Text>
      </View>
      {/* dia chi */}
      <View className="px-1.5 mt-1 flex-row items-center gap-1">
        <Text className="text-gray-600">{estate.location}</Text>
        <MapPin color={'#4B5563'} size={18} />
      </View>
      {/* mt-auto: đẩy hàng tag xuống đáy card -> tag các card luôn thẳng hàng
          flex-wrap: hết chỗ thì tag xuống hàng thay vì bị cắt
          p-1.5: chừa chỗ cho bóng của tag */}
      <View className="flex-row flex-wrap gap-2 p-1.5 mt-2 pt-3">
        {estate.tags.map(tag => (
          <TagItem key={tag.name} icon={tag.icon} title={tag.name} />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  tagShadow: {
    boxShadow: '0px 2px 8px rgba(0, 0, 0, 0.12)',
  },
  cardShadow: {
    boxShadow: '0px 4px 16px rgba(0, 0, 0, 0.25)',
  },
});

export default CardProperty;
