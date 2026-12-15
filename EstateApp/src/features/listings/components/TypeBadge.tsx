import React from 'react';
import { Text, View } from 'react-native';
import { ListingType } from '../types/listing.types';
import { LISTING_TYPE_LABEL } from '../utils/listingLabels';

// Nhãn "Cho thuê" (nền đen) / "Đang bán" (nền trắng) đặt trên ảnh
const TypeBadge = ({
  type,
  className = '',
}: {
  type: ListingType;
  className?: string;
}) => {
  const rent = type === 'RENT';
  return (
    <View
      className={`px-3 py-1.5 rounded-full ${
        rent ? 'bg-foreground/85' : 'bg-card/90'
      } ${className}`}
    >
      <Text
        className={`text-xs font-jakarta-semibold ${
          rent ? 'text-primary-foreground' : 'text-foreground'
        }`}
      >
        {LISTING_TYPE_LABEL[type]}
      </Text>
    </View>
  );
};

export default TypeBadge;
