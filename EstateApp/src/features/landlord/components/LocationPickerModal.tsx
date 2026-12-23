import React, { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { MapPin, X } from 'lucide-react-native';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import { COLORS } from '../../../shared/theme/colors';
import PickerMap from './PickerMap';

interface LocationPickerModalProps {
  visible: boolean;
  initial: { lat: number; lng: number } | null;
  cityName?: string;
  districtName?: string;
  onClose: () => void;
  onPick: (pos: { lat: number; lng: number }) => void;
}

const LocationPickerModal = ({
  visible,
  initial,
  cityName,
  districtName,
  onClose,
  onPick,
}: LocationPickerModalProps) => {
  const insets = useSafeAreaInsets();
  const [pos, setPos] = useState(initial);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView className="flex-1 bg-background" edges={['top']}>
        <View className="flex-row items-center gap-3 px-5 py-2">
          <Pressable
            onPress={onClose}
            hitSlop={8}
            accessibilityLabel="Đóng"
            className="items-center justify-center w-10 h-10 rounded-full bg-card"
          >
            <X size={20} color={COLORS.foreground} />
          </Pressable>
          <View className="flex-1">
            <Text className="text-xl text-foreground font-jakarta-bold">
              Vị trí trên bản đồ
            </Text>
            <Text className="text-xs text-muted-foreground font-jakarta">
              {districtName
                ? `${districtName}, ${cityName} · bấm vào đúng chỗ căn nhà để đặt ghim`
                : 'Bấm vào đúng chỗ căn nhà để đặt ghim'}
            </Text>
          </View>
        </View>

        <View className="flex-1 mx-5 overflow-hidden rounded-[28px] bg-secondary">
          <PickerMap
            cityName={cityName}
            districtName={districtName}
            pin={pos}
            onPick={setPos}
          />
        </View>

        <View
          className="gap-3 px-5 pt-4"
          style={{ paddingBottom: insets.bottom + 16 }}
        >
          <View className="flex-row items-center gap-2">
            <MapPin size={16} color={COLORS.mutedForeground} />
            <Text className="text-sm text-muted-foreground font-jakarta">
              {pos
                ? `${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}`
                : 'Chưa chọn vị trí'}
            </Text>
          </View>
          <PrimaryButton
            title="Dùng vị trí này"
            disabled={!pos}
            onPress={() => {
              if (pos) onPick(pos);
              onClose();
            }}
          />
        </View>
      </SafeAreaView>
    </Modal>
  );
};

export default LocationPickerModal;
