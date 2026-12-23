import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Bath,
  BedDouble,
  Building2,
  LucideIcon,
  MapPin,
  Ruler,
} from 'lucide-react-native';
import FavoriteButton from '../../favorites/components/FavoriteButton';
import { COLORS } from '../../../shared/theme/colors';
import { ListingSummary, PropertyType } from '../types/listing.types';
import { formatArea, formatListingPrice } from '../utils/listingLabels';
import ListingImage from './ListingImage';
import TypeBadge from './TypeBadge';

interface ListingCardProps {
  listing: ListingSummary;
  onPress: () => void;
  width?: number;
}

const TYPE_SHORT: Record<PropertyType, string> = {
  ROOM: 'Phòng trọ',
  APARTMENT: 'Căn hộ',
  HOUSE: 'Nhà riêng',
};

const Stat = ({ icon: Icon, label }: { icon: LucideIcon; label: string }) => (
  <View className="items-center flex-1 gap-1 py-2.5">
    <Icon size={16} color={COLORS.mutedForeground} />
    <Text
      numberOfLines={1}
      className="text-xs text-foreground font-jakarta-medium"
    >
      {label}
    </Text>
  </View>
);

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

    <View className="flex-row items-center gap-3 px-2 pt-3">
      <View className="flex-1 gap-1">
        <Text
          numberOfLines={1}
          className="text-lg text-foreground font-jakarta-semibold"
        >
          {listing.title}
        </Text>
        <View className="self-start px-3 py-1 rounded-full bg-secondary">
          <Text className="text-sm text-foreground font-jakarta-bold">
            {formatListingPrice(listing)}
          </Text>
        </View>
      </View>
      <View className="items-end max-w-[40%] gap-0.5">
        <View className="flex-row items-center gap-1">
          <MapPin size={13} color={COLORS.mutedForeground} />
          <Text
            numberOfLines={1}
            className="shrink text-xs text-foreground font-jakarta-semibold"
          >
            {listing.district}
          </Text>
        </View>
        <Text
          numberOfLines={1}
          className="text-xs text-muted-foreground font-jakarta"
        >
          {listing.city}
        </Text>
      </View>
    </View>

    <View className="flex-row mx-2 mt-3 mb-2 rounded-2xl bg-background">
      <Stat icon={Ruler} label={formatArea(listing.areaM2)} />
      <Stat
        icon={BedDouble}
        label={listing.bedrooms != null ? `${listing.bedrooms} PN` : '— PN'}
      />
      <Stat
        icon={Bath}
        label={listing.bathrooms != null ? `${listing.bathrooms} WC` : '— WC'}
      />
      <Stat icon={Building2} label={TYPE_SHORT[listing.propertyType]} />
    </View>
  </Pressable>
);

const styles = StyleSheet.create({
  card: { boxShadow: '0px 6px 20px rgba(18, 18, 18, 0.06)' },
});

export default ListingCard;
