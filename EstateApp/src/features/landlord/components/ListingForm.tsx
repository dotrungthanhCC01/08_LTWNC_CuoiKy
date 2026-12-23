import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { ChevronDown, Maximize2, MapPin } from 'lucide-react-native';
import Money from '../../../shared/components/Money';
import { useAsync } from '../../../shared/hooks/useAsync';
import { COLORS } from '../../../shared/theme/colors';
import { myListingsApi } from '../api/myListings.api';
import { MyListing, PropertyType } from '../types/landlord.types';
import {
  AMENITIES,
  depositOf,
  groupDigits,
  ListingFormState,
  MAX_IMAGES,
  PROPERTY_TYPE_LABEL,
  REVIEW_FIELDS,
} from '../utils/listingForm';
import ImageGrid, { LocalImage } from './ImageGrid';
import LocationPickerModal from './LocationPickerModal';
import PickerMap from './PickerMap';
import { regionCenter } from '../../../shared/geo/adminBoundaries';
import OptionSheet from './OptionSheet';

type Errors = Partial<Record<keyof ListingFormState | 'images', string>>;

interface ListingFormProps {
  form: ListingFormState;
  onChange: (patch: Partial<ListingFormState>) => void;
  errors: Errors;
  listing?: MyListing;
  locals: LocalImage[];
  onLocalsChange: (imgs: LocalImage[]) => void;
}

const Section = ({
  title,
  children,
  delay = 0,
}: {
  title?: string;
  children: React.ReactNode;
  delay?: number;
}) => (
  <Animated.View entering={FadeInDown.delay(delay).duration(400)}>
    <View className="gap-4 p-5 bg-card rounded-[28px]" style={styles.card}>
      {title ? (
        <Text className="text-base text-foreground font-jakarta">{title}</Text>
      ) : null}
      {children}
    </View>
  </Animated.View>
);

const Label = ({
  text,
  review,
  error,
}: {
  text: string;
  review?: boolean;
  error?: string;
}) => (
  <View className="flex-row items-center justify-between mb-2 ml-1">
    <Text className="text-sm text-muted-foreground font-jakarta-medium">
      {text}
    </Text>
    {error ? (
      <Text className="text-xs text-destructive font-jakarta-medium">
        {error}
      </Text>
    ) : review ? (
      <Text className="text-xs text-amber-700 font-jakarta-medium">
        Duyệt lại
      </Text>
    ) : null}
  </View>
);

const Input = ({ error, ...p }: TextInputProps & { error?: string }) => (
  <TextInput
    placeholderTextColor={COLORS.placeholder}
    className={`px-4 py-3.5 text-base rounded-2xl bg-background text-foreground font-jakarta ${
      error ? 'border border-destructive' : ''
    }`}
    {...p}
  />
);

const SelectBox = ({
  value,
  placeholder,
  onPress,
  error,
}: {
  value?: string;
  placeholder: string;
  onPress: () => void;
  error?: string;
}) => (
  <Pressable
    onPress={onPress}
    className={`flex-row items-center justify-between px-4 py-3.5 rounded-2xl bg-background ${
      error ? 'border border-destructive' : ''
    }`}
  >
    <Text
      className={`text-base font-jakarta ${
        value ? 'text-foreground' : 'text-muted-foreground'
      }`}
    >
      {value ?? placeholder}
    </Text>
    <ChevronDown size={18} color={COLORS.mutedForeground} />
  </Pressable>
);

const Chip = ({
  label,
  on,
  onPress,
}: {
  label: string;
  on: boolean;
  onPress: () => void;
}) => (
  <Pressable
    onPress={onPress}
    className={`px-4 py-2 rounded-full ${
      on ? 'bg-foreground' : 'bg-background'
    }`}
  >
    <Text
      className={`text-sm font-jakarta-medium ${
        on ? 'text-primary-foreground' : 'text-foreground'
      }`}
    >
      {label}
    </Text>
  </Pressable>
);

const ListingForm = ({
  form,
  onChange,
  errors,
  listing,
  locals,
  onLocalsChange,
}: ListingFormProps) => {
  const [sheet, setSheet] = useState<'city' | 'district' | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const cities = useAsync(() => myListingsApi.cities(), []);
  const districts = useAsync(
    () =>
      form.cityId ? myListingsApi.districts(form.cityId) : Promise.resolve([]),
    [form.cityId],
  );

  const isEdit = !!listing;
  const review = (field: string) =>
    isEdit &&
    listing.approvalStatus === 'APPROVED' &&
    REVIEW_FIELDS.includes(field);
  const isRent = form.listingType === 'RENT';
  const price = Number(form.price.replace(/\D/g, '')) || 0;
  const cityName =
    cities.data?.find(c => c.id === form.cityId)?.name ??
    (isEdit && form.cityId === listing.cityId ? listing.city : undefined);
  const districtName =
    districts.data?.find(d => d.id === form.districtId)?.name ??
    (isEdit && form.districtId === listing.districtId
      ? listing.district
      : undefined);
  const toggleAmenity = (code: (typeof AMENITIES)[number]['code']) =>
    onChange({
      amenities: form.amenities.includes(code)
        ? form.amenities.filter(a => a !== code)
        : [...form.amenities, code],
    });

  return (
    <View className="gap-3">
      <Section title="Loại tin">
        {!isEdit ? (
          <View className="flex-row p-1 rounded-full bg-background">
            {(['RENT', 'SALE'] as const).map(t => {
              const on = form.listingType === t;
              return (
                <Pressable
                  key={t}
                  onPress={() => onChange({ listingType: t })}
                  className={`flex-1 items-center py-2.5 rounded-full ${
                    on ? 'bg-foreground' : ''
                  }`}
                >
                  <Text
                    className={`text-sm font-jakarta-semibold ${
                      on ? 'text-primary-foreground' : 'text-muted-foreground'
                    }`}
                  >
                    {t === 'RENT' ? 'Cho thuê' : 'Cần bán'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
        <View>
          <Label text="Loại bất động sản" review={review('propertyType')} />
          <View className="flex-row flex-wrap gap-2">
            {(Object.keys(PROPERTY_TYPE_LABEL) as PropertyType[]).map(p => (
              <Chip
                key={p}
                label={PROPERTY_TYPE_LABEL[p]}
                on={form.propertyType === p}
                onPress={() => onChange({ propertyType: p })}
              />
            ))}
          </View>
        </View>
      </Section>

      <Section delay={60}>
        <View>
          <Label text="Tiêu đề" review={review('title')} error={errors.title} />
          <Input
            value={form.title}
            onChangeText={title => onChange({ title })}
            placeholder="Phòng 25m² gần ĐH Bách Khoa"
            maxLength={200}
            error={errors.title}
          />
        </View>
        <View>
          <Label
            text="Mô tả"
            review={review('description')}
            error={errors.description}
          />
          <Input
            value={form.description}
            onChangeText={description => onChange({ description })}
            placeholder="Phòng mới sửa, khép kín, giờ giấc tự do…"
            multiline
            textAlignVertical="top"
            maxLength={5000}
            style={styles.textarea}
            error={errors.description}
          />
        </View>
      </Section>

      <Section title="Giá & diện tích" delay={120}>
        <View>
          <Label
            text={isRent ? 'Giá thuê / tháng (đ)' : 'Giá bán (đ)'}
            error={errors.price}
          />
          <Input
            value={groupDigits(form.price)}
            onChangeText={v => onChange({ price: v.replace(/\D/g, '') })}
            keyboardType="number-pad"
            placeholder={isRent ? '3.500.000' : '2.500.000.000'}
            error={errors.price}
          />
        </View>
        {isRent ? (
          <View className="flex-row items-end justify-between px-1">
            <Text className="text-sm text-muted-foreground font-jakarta">
              {isEdit ? 'Tiền cọc mới' : 'Tiền cọc'} (10% giá thuê)
            </Text>
            <View className="items-end">
              {isEdit &&
              listing.depositAmountVnd != null &&
              listing.depositAmountVnd !== depositOf(price) ? (
                <Text className="text-xs line-through text-muted-foreground font-jakarta">
                  {listing.depositAmountVnd.toLocaleString('vi-VN')}
                </Text>
              ) : null}
              <Money
                value={depositOf(price)}
                className="text-xl text-foreground"
              />
            </View>
          </View>
        ) : null}
        <View className="flex-row gap-2.5">
          <View className="flex-1">
            <Label text="Diện tích m²" />
            <Input
              value={form.area}
              onChangeText={area => onChange({ area })}
              keyboardType="decimal-pad"
              placeholder="25"
              error={errors.area}
            />
          </View>
          <View className="flex-1">
            <Label text="Phòng ngủ" />
            <Input
              value={form.bedrooms}
              onChangeText={bedrooms => onChange({ bedrooms })}
              keyboardType="number-pad"
              placeholder="1"
              error={errors.bedrooms}
            />
          </View>
          <View className="flex-1">
            <Label text="Phòng tắm" />
            <Input
              value={form.bathrooms}
              onChangeText={bathrooms => onChange({ bathrooms })}
              keyboardType="number-pad"
              placeholder="1"
              error={errors.bathrooms}
            />
          </View>
        </View>
        {errors.area ? (
          <Text className="ml-1 -mt-2 text-xs text-destructive font-jakarta-medium">
            {errors.area}
          </Text>
        ) : null}
        <View>
          <Label text="Tiện ích" />
          <View className="flex-row flex-wrap gap-2">
            {AMENITIES.map(a => (
              <Chip
                key={a.code}
                label={a.label}
                on={form.amenities.includes(a.code)}
                onPress={() => toggleAmenity(a.code)}
              />
            ))}
          </View>
        </View>
      </Section>

      <Section title="Vị trí" delay={180}>
        <View className="flex-row gap-2.5">
          <View className="flex-1">
            <Label text="Tỉnh / thành" review={review('cityId')} />
            <SelectBox
              value={cityName}
              placeholder="Chọn"
              onPress={() => setSheet('city')}
              error={errors.cityId}
            />
          </View>
          <View className="flex-1">
            <Label text="Quận / huyện" />
            <SelectBox
              value={districtName}
              placeholder="Chọn"
              onPress={() => form.cityId && setSheet('district')}
              error={errors.districtId}
            />
          </View>
        </View>
        <View>
          <Label
            text="Địa chỉ cụ thể"
            review={review('address')}
            error={errors.address}
          />
          <Input
            value={form.address}
            onChangeText={address => onChange({ address })}
            placeholder="Số nhà, ngõ, đường, phường"
            maxLength={300}
            error={errors.address}
          />
        </View>
        <View
          className={`overflow-hidden rounded-2xl bg-secondary ${
            errors.lat ? 'border border-destructive' : ''
          }`}
          style={styles.map}
        >
          <PickerMap
            cityName={cityName}
            districtName={districtName}
            pin={
              form.lat != null && form.lng != null
                ? { lat: form.lat, lng: form.lng }
                : null
            }
            onPick={p => onChange({ lat: p.lat, lng: p.lng })}
          />
        </View>
        <View className="flex-row items-center gap-3">
          <View className="items-center justify-center w-10 h-10 rounded-full bg-background">
            <MapPin size={18} color={COLORS.foreground} />
          </View>
          <View className="flex-1">
            <Text className="text-sm text-foreground font-jakarta-semibold">
              {form.lat != null
                ? 'Đã ghim trên bản đồ'
                : 'Bấm lên bản đồ để ghim vị trí'}
            </Text>
            <Text
              className={`text-xs font-jakarta ${
                errors.lat ? 'text-destructive' : 'text-muted-foreground'
              }`}
            >
              {form.lat != null && form.lng != null
                ? `${form.lat.toFixed(5)}, ${form.lng.toFixed(5)}`
                : errors.lat ?? 'Người thuê tìm tin của bạn trên bản đồ'}
            </Text>
          </View>
          {review('lat') ? (
            <Text className="text-xs text-amber-700 font-jakarta-medium">
              Duyệt lại
            </Text>
          ) : null}
          <Pressable
            onPress={() => setMapOpen(true)}
            hitSlop={6}
            className="flex-row items-center gap-1.5 px-3 py-2 rounded-full bg-background active:opacity-70"
          >
            <Maximize2 size={14} color={COLORS.foreground} />
            <Text className="text-xs text-foreground font-jakarta-semibold">
              Mở rộng
            </Text>
          </Pressable>
        </View>
      </Section>

      <Section delay={240}>
        <Label
          text={`Ảnh · ${
            (listing?.images.length ?? 0) + locals.length
          } / ${MAX_IMAGES}`}
          review={
            isEdit && listing.approvalStatus === 'APPROVED' && locals.length > 0
          }
          error={errors.images}
        />
        <ImageGrid
          existing={[...(listing?.images ?? [])]
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map(i => i.url)}
          locals={locals}
          max={MAX_IMAGES}
          onAdd={imgs => onLocalsChange([...locals, ...imgs])}
          onRemoveLocal={i => onLocalsChange(locals.filter((_, j) => j !== i))}
        />
      </Section>

      <OptionSheet
        visible={sheet === 'city'}
        title="Tỉnh / thành"
        options={cities.data ?? []}
        selectedId={form.cityId}
        loading={cities.loading}
        onClose={() => setSheet(null)}
        onSelect={c =>
          c.id !== form.cityId &&
          onChange({
            cityId: c.id,
            districtId: '',
            ...(regionCenter(c.name) ?? {}),
          })
        }
      />
      <OptionSheet
        visible={sheet === 'district'}
        title="Quận / huyện"
        options={districts.data ?? []}
        selectedId={form.districtId}
        loading={districts.loading}
        onClose={() => setSheet(null)}
        onSelect={d =>
          onChange({
            districtId: d.id,
            ...(regionCenter(cityName, d.name) ?? {}),
          })
        }
      />
      {mapOpen ? (
        <LocationPickerModal
          visible
          initial={
            form.lat != null && form.lng != null
              ? { lat: form.lat, lng: form.lng }
              : null
          }
          cityName={cityName}
          districtName={districtName}
          onClose={() => setMapOpen(false)}
          onPick={p => onChange({ lat: p.lat, lng: p.lng })}
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { boxShadow: '0px 6px 20px rgba(18, 18, 18, 0.06)' },
  textarea: { minHeight: 110 },
  map: { height: 260 },
});

export default ListingForm;
