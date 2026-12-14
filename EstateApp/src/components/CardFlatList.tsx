import { View, Image, StyleSheet } from 'react-native';
import React from 'react';
import { Estate } from '../types/Properties.type';

interface CardFlatListProps {
  estate: Estate;
}
const CardFlatList = ({ estate }: CardFlatListProps) => {
  return (
    <View
      className="flex-row p-1 justify-between w-full h-[120px] bg-white rounded-3xl"
      style={styles.shadow}
    >
      <Image source={estate.image} className="w-[150px] h-full rounded-3xl" />
    </View>
  );
};

const styles = StyleSheet.create({
  shadow: {
    boxShadow: '0px 4px 16px rgba(0, 0, 0, 0.12)',
  },
});

export default CardFlatList;
