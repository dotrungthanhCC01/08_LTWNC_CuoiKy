import React from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { ImagePlus, X } from 'lucide-react-native';
import { toDeviceUrl } from '../../../shared/api/apiClient';
import { COLORS } from '../../../shared/theme/colors';

// Ảnh chọn từ máy, chưa tải lên
export type LocalImage = { uri: string; type: string };

interface ImageGridProps {
  // Ảnh đã có trên BE (link xem)
  existing: string[];
  locals: LocalImage[];
  max: number;
  onAdd: (imgs: LocalImage[]) => void;
  onRemoveLocal: (index: number) => void;
}

// BE nhận JPEG / PNG / WebP (LISTING_IMAGE_TYPES)
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];

// Lưới ảnh 4 cột: ảnh cũ + ảnh mới chọn (có nút bỏ) + ô "Thêm ảnh" mở thư viện ảnh của máy.
// BE chưa có API xóa ảnh → ảnh đã tải lên chỉ xem, không bỏ được ở đây (giống web).
const ImageGrid = ({
  existing,
  locals,
  max,
  onAdd,
  onRemoveLocal,
}: ImageGridProps) => {
  const room = max - existing.length - locals.length;

  const pick = async () => {
    // Nạp lười: module native, Jest không có
    const { launchImageLibrary } =
      require('react-native-image-picker') as typeof import('react-native-image-picker');
    const res = await launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: room,
      quality: 0.8,
      maxWidth: 1920,
      maxHeight: 1920,
    });
    if (res.didCancel) return;
    if (res.errorCode) {
      Alert.alert(
        'Không mở được thư viện ảnh',
        res.errorMessage ?? res.errorCode,
      );
      return;
    }
    const picked = (res.assets ?? [])
      .filter(a => a.uri)
      .map(a => ({ uri: a.uri!, type: a.type ?? 'image/jpeg' }));
    const ok = picked.filter(a => ALLOWED.includes(a.type));
    if (ok.length < picked.length)
      Alert.alert('Bỏ qua vài ảnh', 'Chỉ nhận ảnh JPEG, PNG hoặc WebP.');
    onAdd(ok.slice(0, room));
  };

  const cells = [
    ...existing.map(uri => ({ uri: toDeviceUrl(uri), local: -1 })),
    ...locals.map((l, i) => ({ uri: l.uri, local: i })),
  ];

  return (
    <View className="flex-row flex-wrap" style={styles.grid}>
      {cells.map((c, i) => (
        <View key={`${c.uri}-${i}`} style={styles.cell}>
          <Image
            source={{ uri: c.uri }}
            className="w-full h-full rounded-2xl bg-secondary"
          />
          {i === 0 ? (
            <View className="absolute px-2 py-0.5 rounded-md left-1.5 bottom-1.5 bg-foreground">
              <Text className="text-[10px] text-primary-foreground font-jakarta-semibold">
                Ảnh bìa
              </Text>
            </View>
          ) : null}
          {c.local >= 0 ? (
            <Pressable
              onPress={() => onRemoveLocal(c.local)}
              hitSlop={6}
              accessibilityLabel="Bỏ ảnh"
              className="absolute items-center justify-center w-6 h-6 rounded-full -top-1.5 -right-1.5 bg-foreground"
            >
              <X size={14} color={COLORS.background} />
            </Pressable>
          ) : null}
        </View>
      ))}
      {room > 0 ? (
        <Pressable
          onPress={pick}
          accessibilityLabel="Thêm ảnh"
          style={styles.cell}
          className="items-center justify-center gap-1 border-2 border-dashed rounded-2xl border-border active:opacity-70"
        >
          <ImagePlus size={22} color={COLORS.foreground} />
          <Text className="text-[11px] text-muted-foreground font-jakarta">
            Thêm ảnh
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  grid: { gap: 8 },
  // 4 ô / hàng: (100% - 3 khe 8px) / 4
  cell: { width: '23%', aspectRatio: 1 },
});

export default ImageGrid;
