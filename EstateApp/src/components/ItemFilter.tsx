import { View, Text } from 'react-native';
import React from 'react';
import { LucideIcon } from 'lucide-react-native';

interface ItemFilterProps {
  icon: LucideIcon;
  text: string;
}
const ItemFilter = ({ icon: Icon, text }: ItemFilterProps) => {
  return (
    <View className="bg-[#F6F5F8] rounded-xl flex flex-row gap-3 items-center justify-center px-3 py-1.5">
      <View className="p-2 bg-white rounded-xl">
        <Icon size={22} color="black" className="font-bold" />
      </View>
      <Text className="text-lg font-semibold">{text}</Text>
    </View>
  );
};

export default ItemFilter;
