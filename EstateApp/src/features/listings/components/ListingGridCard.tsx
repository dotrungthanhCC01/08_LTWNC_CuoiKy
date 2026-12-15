import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import FavoriteButton from '../../favorites/components/FavoriteButton';
import { ListingSummary } from '../types/listing.types';
import { formatListingPrice, PROPERTY_TYPE_LABEL } from '../utils/listingLabels';
import ListingImage from './ListingImage';
import TypeBadge from './TypeBadge';

interface ListingGridCardProps {
  listing: ListingSummary;
  onPress: () => void;
  // Ảnh cao thấp xen kẽ để lưới 2 cột so le (kiểu masonry)
  imageHeight?: number;
}

// Thẻ tin nhỏ cho lưới 2 cột (tìm kiếm, yêu thích)
const ListingGridCard = ({
  listing,
  onPress,
  imageHeight = 150,
}: ListingGridCardProps) => (
  <Pressable
    onPress={onPress}
    style={styles.card}
    className="p-1.5 bg-card rounded-3xl active:opacity-90"
  >
    <View>
      <ListingImage
        uri={listing.coverImageUrl}
        style={{ height: imageHeight }}
        className="w-full rounded-[20px]"
        iconSize={26}
      />
      <FavoriteButton
        listing={listing}
        size={16}
        className="absolute w-8 h-8 top-2 right-2 bg-card/90"
      />
      <TypeBadge type={listing.listingType} className="absolute bottom-2 left-2" />
    </View>
    <View className="gap-1 px-1.5 pt-2.5 pb-1.5">
      <Text
        numberOfLines={1}
        className="text-base text-foreground font-jakarta-semibold"
      >
        {listing.title}
      </Text>
      <Text numberOfLines={1} className="text-xs text-muted-foreground font-jakarta">
        {PROPERTY_TYPE_LABEL[listing.propertyType]} · {listing.district}
      </Text>
      <Text
        numberOfLines={1}
        className="mt-0.5 text-sm text-foreground font-jakarta-bold"
      >
        {formatListingPrice(listing)}
      </Text>
    </View>
  </Pressable>
);

const styles = StyleSheet.create({
  card: { boxShadow: '0px 4px 14px rgba(18, 18, 18, 0.05)' },
});

export default ListingGridCard;
