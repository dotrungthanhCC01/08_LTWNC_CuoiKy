import React from 'react';
import { View } from 'react-native';
import { ListingSummary } from '../types/listing.types';
import ListingGridCard from './ListingGridCard';

interface MasonryGridProps {
  items: ListingSummary[];
  onPressItem: (item: ListingSummary) => void;
}

// Lưới 2 cột so le: cột trái ảnh cao-thấp, cột phải thấp-cao
const HEIGHTS = [[170, 135], [135, 170]];

const MasonryGrid = ({ items, onPressItem }: MasonryGridProps) => {
  const columns = [0, 1].map(col => items.filter((_, i) => i % 2 === col));
  return (
    <View className="flex-row gap-3">
      {columns.map((column, col) => (
        <View key={col} className="flex-1 gap-3">
          {column.map((item, row) => (
            <ListingGridCard
              key={item.id}
              listing={item}
              imageHeight={HEIGHTS[col][row % 2]}
              onPress={() => onPressItem(item)}
            />
          ))}
        </View>
      ))}
    </View>
  );
};

export default MasonryGrid;
