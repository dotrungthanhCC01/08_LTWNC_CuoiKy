import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowUpRight } from 'lucide-react-native';
import { COLORS } from '../../../shared/theme/colors';
import { PopularCity } from '../hooks/usePopularCities';
import ListingImage from './ListingImage';

// Thẻ "Khu vực nổi bật": ảnh trái, tên tỉnh + số tin, nút mũi tên
const LocationCard = ({
  city,
  onPress,
}: {
  city: PopularCity;
  onPress: () => void;
}) => (
  <Pressable
    onPress={onPress}
    style={styles.card}
    className="flex-row items-center gap-4 p-2 pr-4 bg-card rounded-3xl active:opacity-90"
  >
    <ListingImage
      uri={city.coverImageUrl}
      className="w-28 h-24 rounded-[20px]"
      iconSize={24}
    />
    <View className="flex-1 gap-1">
      <Text numberOfLines={1} className="text-lg text-foreground font-jakarta-bold">
        {city.name}
      </Text>
      <Text className="text-sm text-muted-foreground font-jakarta">
        {city.total} tin đăng
      </Text>
      <Text numberOfLines={1} className="text-xs text-muted-foreground font-jakarta">
        Phòng trọ, căn hộ, nhà nguyên căn
      </Text>
    </View>
    <View className="items-center justify-center w-10 h-10 rounded-full bg-secondary">
      <ArrowUpRight size={18} color={COLORS.foreground} />
    </View>
  </Pressable>
);

const styles = StyleSheet.create({
  card: { boxShadow: '0px 4px 14px rgba(18, 18, 18, 0.05)' },
});

export default LocationCard;
