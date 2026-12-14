import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { ChevronLeft, Heart, ShieldCheck } from 'lucide-react-native';
import { ClientNavProp, ClientRoute } from '../../navigation/types';
import { useAppStore } from '../../store/useAppStore';
import { Button } from '../../components/Button';

// Thành – Module 1
export const PropertyDetailScreen: React.FC = () => {
  const route = useRoute<ClientRoute<'PropertyDetail'>>();
  const navigation = useNavigation<ClientNavProp>();
  const { id, title } = route.params;
  const { favorites, toggleFavorite } = useAppStore();
  const isFav = favorites.includes(id);

  return (
    <View className="flex-1 bg-white p-6">
      <View className="flex-row items-center justify-between pb-4">
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          className="h-10 w-10 items-center justify-center rounded-full bg-slate-100"
        >
          <ChevronLeft size={24} color="#0f172a" />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => toggleFavorite(id)}
          className="h-10 w-10 items-center justify-center rounded-full bg-slate-100"
        >
          <Heart
            size={22}
            color={isFav ? '#ef4444' : '#64748b'}
            fill={isFav ? '#ef4444' : 'none'}
          />
        </TouchableOpacity>
      </View>

      <Text className="mt-4 text-2xl font-bold text-slate-900">{title}</Text>
      <Text className="text-sm text-slate-500">Mã căn: {id}</Text>

      <View className="mt-6 rounded-2xl bg-emerald-50 p-4 border border-emerald-100">
        <View className="flex-row items-center">
          <ShieldCheck size={20} color="#059669" />
          <Text className="ml-2 font-semibold text-emerald-800">
            Sổ hồng chính chủ - Pháp lý đầy đủ
          </Text>
        </View>
        <Text className="mt-2 text-xs text-emerald-700 leading-5">
          Dự án đã được thẩm định pháp lý và có hỗ trợ vay ngân hàng tới 70% giá trị hợp đồng.
        </Text>
      </View>

      <View className="mt-auto">
        <Button
          title="Liên hệ tư vấn viên"
          size="lg"
          onPress={() =>
            navigation.navigate('DepositConfirmation', { propertyId: id })
          }
        />
      </View>
    </View>
  );
};
