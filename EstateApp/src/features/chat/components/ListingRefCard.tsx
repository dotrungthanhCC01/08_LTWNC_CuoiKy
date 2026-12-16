import React, { useEffect, useMemo } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { House } from 'lucide-react-native';
import { toDeviceUrl } from '../../../shared/api/apiClient';
import { COLORS } from '../../../shared/theme/colors';
import { useChatStore } from '../store/useChatStore';

interface ListingRefCardProps {
  listingId: string;
  // Bấm thẻ (người thuê: mở chi tiết tin). Không truyền = thẻ chỉ để xem
  onPress?: (listingId: string) => void;
}

const formatVnd = (v: number) => `${v.toLocaleString('vi-VN')} đ`;

// Thẻ tin đăng nhỏ trong khung chat: ảnh bìa, tiêu đề, giá (GET /listings/:id, nhớ trong store)
const ListingRefCard = ({ listingId, onPress }: ListingRefCardProps) => {
  const value = useChatStore(s => s.listingRefs[listingId]);
  const ref = value || null;
  const failed = value === false;
  const load = useChatStore(s => s.loadListingRef);

  useEffect(() => {
    load(listingId);
  }, [listingId, load]);

  const cover = useMemo(
    () => [...(ref?.images ?? [])].sort((a, b) => a.sortOrder - b.sortOrder)[0]?.url,
    [ref?.images],
  );

  return (
    <Pressable
      disabled={!onPress || !ref}
      onPress={() => onPress?.(listingId)}
      className="flex-row items-center gap-3 p-2 rounded-2xl bg-background active:opacity-70"
    >
      <View className="items-center justify-center w-12 h-12 overflow-hidden rounded-xl bg-secondary">
        {cover ? (
          <Image source={{ uri: toDeviceUrl(cover) }} className="w-12 h-12" />
        ) : (
          <House size={20} color={COLORS.mutedForeground} />
        )}
      </View>
      <View className="flex-1">
        <Text numberOfLines={1} className="text-sm text-foreground font-jakarta-semibold">
          {ref ? ref.title : failed ? 'Tin đăng không còn' : 'Đang tải tin đăng…'}
        </Text>
        {ref ? (
          <Text className="text-xs text-muted-foreground font-jakarta">
            {formatVnd(ref.priceVnd)}
            {ref.listingType === 'RENT' ? ' / tháng' : ''}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
};

export default ListingRefCard;
