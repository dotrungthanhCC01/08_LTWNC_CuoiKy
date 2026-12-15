import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import { COLORS } from '../../../shared/theme/colors';
import { useAsync } from '../../../shared/hooks/useAsync';
import { listingsApi } from '../api/listings.api';
import { Amenity, ListingFilters } from '../types/listing.types';
import {
  AMENITIES,
  LISTING_TYPE_LABEL,
  PROPERTY_TYPE_LABEL,
} from '../utils/listingLabels';
import Chip from './Chip';

type Range = { label: string; min?: number; max?: number };

const M = 1_000_000;
const B = 1_000_000_000;
const RENT_PRICES: Range[] = [
  { label: 'Dưới 3 triệu', max: 3 * M },
  { label: '3 – 5 triệu', min: 3 * M, max: 5 * M },
  { label: '5 – 10 triệu', min: 5 * M, max: 10 * M },
  { label: '10 – 20 triệu', min: 10 * M, max: 20 * M },
  { label: 'Trên 20 triệu', min: 20 * M },
];
const SALE_PRICES: Range[] = [
  { label: 'Dưới 2 tỷ', max: 2 * B },
  { label: '2 – 5 tỷ', min: 2 * B, max: 5 * B },
  { label: '5 – 10 tỷ', min: 5 * B, max: 10 * B },
  { label: 'Trên 10 tỷ', min: 10 * B },
];
const AREAS: Range[] = [
  { label: 'Dưới 20 m²', max: 20 },
  { label: '20 – 40 m²', min: 20, max: 40 },
  { label: '40 – 70 m²', min: 40, max: 70 },
  { label: '70 – 100 m²', min: 70, max: 100 },
  { label: 'Trên 100 m²', min: 100 },
];
const ROOMS = [1, 2, 3, 4];

const Section = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <View className="gap-3">
    <Text className="text-base text-foreground font-jakarta-semibold">
      {title}
    </Text>
    <View className="flex-row flex-wrap gap-2">{children}</View>
  </View>
);

interface FilterSheetProps {
  visible: boolean;
  value: ListingFilters;
  onClose: () => void;
  onApply: (filters: ListingFilters) => void;
}

// Bảng lọc trượt từ dưới lên. Sửa trên bản nháp, bấm "Xem kết quả" mới áp dụng.
const FilterSheet = ({ visible, value, onClose, onApply }: FilterSheetProps) => {
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState<ListingFilters>(value);
  const cities = useAsync(() => listingsApi.cities(), []);
  const districts = useAsync(
    () =>
      draft.cityId ? listingsApi.districts(draft.cityId) : Promise.resolve([]),
    [draft.cityId],
  );

  // Mỗi lần mở: bắt đầu từ bộ lọc đang dùng
  useEffect(() => {
    if (visible) setDraft(value);
  }, [visible, value]);

  const set = (patch: Partial<ListingFilters>) =>
    setDraft(prev => ({ ...prev, ...patch }));

  const prices = draft.listingType === 'SALE' ? SALE_PRICES : RENT_PRICES;
  const isRange = (r: Range, min?: number, max?: number) =>
    r.min === min && r.max === max;

  const toggleAmenity = (code: Amenity) => {
    const list = draft.amenities ?? [];
    set({
      amenities: list.includes(code)
        ? list.filter(a => a !== code)
        : [...list, code],
    });
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View className="justify-end flex-1 bg-black/40">
        <Pressable className="flex-1" onPress={onClose} />
        <View className="max-h-[88%] bg-background rounded-t-[32px]">
          <View className="flex-row items-center justify-between px-6 pt-5 pb-3">
            <Text className="text-xl text-foreground font-jakarta-bold">
              Bộ lọc
            </Text>
            <Pressable
              onPress={onClose}
              hitSlop={8}
              className="items-center justify-center rounded-full w-9 h-9 bg-card"
            >
              <X size={18} color={COLORS.foreground} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerClassName="gap-6 px-6 pb-6"
            showsVerticalScrollIndicator={false}
          >
            <Section title="Nhu cầu">
              <Chip
                label="Tất cả"
                active={!draft.listingType}
                onPress={() => set({ listingType: undefined })}
              />
              {(['RENT', 'SALE'] as const).map(t => (
                <Chip
                  key={t}
                  label={LISTING_TYPE_LABEL[t]}
                  active={draft.listingType === t}
                  // Đổi thuê ↔ bán thì khoảng giá cũ không còn hợp → bỏ
                  onPress={() =>
                    set({ listingType: t, minPrice: undefined, maxPrice: undefined })
                  }
                />
              ))}
            </Section>

            <Section title="Loại bất động sản">
              <Chip
                label="Tất cả"
                active={!draft.propertyType}
                onPress={() => set({ propertyType: undefined })}
              />
              {(['ROOM', 'APARTMENT', 'HOUSE'] as const).map(t => (
                <Chip
                  key={t}
                  label={PROPERTY_TYPE_LABEL[t]}
                  active={draft.propertyType === t}
                  onPress={() => set({ propertyType: t })}
                />
              ))}
            </Section>

            <Section title="Tỉnh / thành phố">
              <Chip
                label="Toàn quốc"
                active={!draft.cityId}
                onPress={() => set({ cityId: undefined, districtId: undefined })}
              />
              {(cities.data ?? []).map(c => (
                <Chip
                  key={c.id}
                  label={c.name}
                  active={draft.cityId === c.id}
                  onPress={() => set({ cityId: c.id, districtId: undefined })}
                />
              ))}
            </Section>

            {draft.cityId && (districts.data?.length ?? 0) > 0 ? (
              <Section title="Quận / huyện">
                <Chip
                  label="Tất cả"
                  active={!draft.districtId}
                  onPress={() => set({ districtId: undefined })}
                />
                {(districts.data ?? []).map(d => (
                  <Chip
                    key={d.id}
                    label={d.name}
                    active={draft.districtId === d.id}
                    onPress={() => set({ districtId: d.id })}
                  />
                ))}
              </Section>
            ) : null}

            <Section title={draft.listingType === 'SALE' ? 'Giá bán' : 'Giá thuê / tháng'}>
              <Chip
                label="Bất kỳ"
                active={!draft.minPrice && !draft.maxPrice}
                onPress={() => set({ minPrice: undefined, maxPrice: undefined })}
              />
              {prices.map(r => (
                <Chip
                  key={r.label}
                  label={r.label}
                  active={isRange(r, draft.minPrice, draft.maxPrice)}
                  onPress={() => set({ minPrice: r.min, maxPrice: r.max })}
                />
              ))}
            </Section>

            <Section title="Diện tích">
              <Chip
                label="Bất kỳ"
                active={!draft.minArea && !draft.maxArea}
                onPress={() => set({ minArea: undefined, maxArea: undefined })}
              />
              {AREAS.map(r => (
                <Chip
                  key={r.label}
                  label={r.label}
                  active={isRange(r, draft.minArea, draft.maxArea)}
                  onPress={() => set({ minArea: r.min, maxArea: r.max })}
                />
              ))}
            </Section>

            <Section title="Phòng ngủ">
              <Chip
                label="Bất kỳ"
                active={!draft.minBedrooms}
                onPress={() => set({ minBedrooms: undefined })}
              />
              {ROOMS.map(n => (
                <Chip
                  key={n}
                  label={`${n}+`}
                  active={draft.minBedrooms === n}
                  onPress={() => set({ minBedrooms: n })}
                />
              ))}
            </Section>

            <Section title="Phòng tắm">
              <Chip
                label="Bất kỳ"
                active={!draft.minBathrooms}
                onPress={() => set({ minBathrooms: undefined })}
              />
              {ROOMS.slice(0, 3).map(n => (
                <Chip
                  key={n}
                  label={`${n}+`}
                  active={draft.minBathrooms === n}
                  onPress={() => set({ minBathrooms: n })}
                />
              ))}
            </Section>

            <Section title="Tiện ích">
              {AMENITIES.map(a => (
                <Chip
                  key={a.code}
                  label={a.label}
                  active={draft.amenities?.includes(a.code)}
                  onPress={() => toggleAmenity(a.code)}
                />
              ))}
            </Section>

            <View className="flex-row items-center justify-between px-4 py-3 rounded-2xl bg-card">
              <View className="flex-1 pr-3">
                <Text className="text-base text-foreground font-jakarta-semibold">
                  Chỉ tin còn trống
                </Text>
                <Text className="text-xs text-muted-foreground font-jakarta">
                  Ẩn tin đang giữ chỗ, đã đặt cọc hoặc đã cho thuê
                </Text>
              </View>
              <Switch
                value={!!draft.available}
                onValueChange={v => set({ available: v || undefined })}
                trackColor={{ true: COLORS.foreground, false: COLORS.border }}
                thumbColor={COLORS.card}
              />
            </View>
          </ScrollView>

          <View
            style={{ paddingBottom: insets.bottom + 12 }}
            className="flex-row gap-3 px-6 pt-3 border-t border-border"
          >
            <View className="flex-1">
              <PrimaryButton
                title="Đặt lại"
                variant="light"
                onPress={() =>
                  setDraft({ keyword: draft.keyword, sort: draft.sort })
                }
              />
            </View>
            <View className="flex-[2]">
              <PrimaryButton
                title="Xem kết quả"
                onPress={() => {
                  onApply(draft);
                  onClose();
                }}
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

// Đếm số bộ lọc đang bật (hiện chấm số trên nút lọc)
export const countActiveFilters = (f: ListingFilters) =>
  [
    f.listingType,
    f.propertyType,
    f.cityId,
    f.minPrice ?? f.maxPrice,
    f.minArea ?? f.maxArea,
    f.minBedrooms,
    f.minBathrooms,
    f.amenities?.length ? 1 : undefined,
    f.available,
  ].filter(v => v !== undefined && v !== null).length;

export default FilterSheet;
