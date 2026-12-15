import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Bath, BedDouble, MapPin, Ruler } from 'lucide-react-native';
import FavoriteButton from '../../favorites/components/FavoriteButton';
import { ListingSummary } from '../types/listing.types';
import {
  formatArea,
  formatListingPrice,
  PROPERTY_TYPE_LABEL,
} from '../utils/listingLabels';
import InfoPill from './InfoPill';
import ListingImage from './ListingImage';
import TypeBadge from './TypeBadge';

interface ListingCardProps {
  listing: ListingSummary;
  onPress: () => void;
  width?: number;
}

// Thẻ tin lớn (trượt ngang ở trang chủ): ảnh + nhãn + tim, tên + giá, các viên thông tin
const ListingCard = ({ listing, onPress, width = 300 }: ListingCardProps) => (
  <Pressable
    onPress={onPress}
    style={[styles.card, { width }]}
    className="p-2 bg-card rounded-[28px] active:opacity-90"
  >
    <View>
      <ListingImage
        uri={listing.coverImageUrl}
        className="w-full h-[190px] rounded-[22px]"
      />
      <View className="absolute flex-row items-center justify-between top-3 left-3 right-3">
        <TypeBadge type={listing.listingType} />
        <FavoriteButton listing={listing} />
      </View>
    </View>

    <View className="gap-1 px-2 pt-3">
      <Text
        numberOfLines={1}
        className="text-lg text-foreground font-jakarta-semibold"
      >
        {listing.title}
      </Text>
      <Text className="text-base text-foreground font-jakarta-bold">
        {formatListingPrice(listing)}
      </Text>
    </View>

    <View className="flex-row flex-wrap gap-1.5 px-2 pt-3 pb-2">
      <InfoPill icon={MapPin} label={listing.district} />
      <InfoPill icon={Ruler} label={formatArea(listing.areaM2)} />
      {listing.bedrooms != null ? (
        <InfoPill icon={BedDouble} label={`${listing.bedrooms} PN`} />
      ) : (
        <InfoPill icon={BedDouble} label={PROPERTY_TYPE_LABEL[listing.propertyType]} />
      )}
      {listing.bathrooms != null ? (
        <InfoPill icon={Bath} label={`${listing.bathrooms} WC`} />
      ) : null}
    </View>
  </Pressable>
);

const styles = StyleSheet.create({
  card: { boxShadow: '0px 6px 20px rgba(18, 18, 18, 0.06)' },
});

export default ListingCard;
