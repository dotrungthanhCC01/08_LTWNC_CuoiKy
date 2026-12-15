import React, { useState } from 'react';
import { Image, ImageStyle, StyleProp, View } from 'react-native';
import { Building2 } from 'lucide-react-native';
import { toDeviceUrl } from '../../../shared/api/apiClient';
import { COLORS } from '../../../shared/theme/colors';

interface ListingImageProps {
  uri?: string | null;
  className?: string;
  style?: StyleProp<ImageStyle>;
  iconSize?: number;
}

// Ảnh tin đăng: chưa có ảnh / link hết hạn → khung xám có icon toà nhà
const ListingImage = ({
  uri,
  className = '',
  style,
  iconSize = 32,
}: ListingImageProps) => {
  const [failed, setFailed] = useState(false);
  if (!uri || failed) {
    return (
      <View
        style={style}
        className={`items-center justify-center bg-secondary ${className}`}
      >
        <Building2 size={iconSize} color={COLORS.mutedForeground} />
      </View>
    );
  }
  return (
    <Image
      source={{ uri: toDeviceUrl(uri) }}
      resizeMode="cover"
      onError={() => setFailed(true)}
      style={style}
      className={`bg-secondary ${className}`}
    />
  );
};

export default ListingImage;
