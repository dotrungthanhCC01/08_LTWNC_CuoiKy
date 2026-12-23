import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight, LucideIcon } from 'lucide-react-native';
import { COLORS } from '../../../shared/theme/colors';
import { rowStyles } from './rowStyles';

export type MenuItem = {
  label: string;
  icon: LucideIcon;
  onPress: () => void;
};

interface MenuRowProps {
  item: MenuItem;
  last?: boolean;
}

const MenuRow = ({ item, last }: MenuRowProps) => {
  const Icon = item.icon;
  return (
    <Pressable onPress={item.onPress}>
      {({ pressed }) => (
        <View
          style={[
            rowStyles.row,
            !last && rowStyles.divider,
            pressed && styles.pressed,
          ]}
        >
          <View style={rowStyles.icon}>
            <Icon size={18} color={COLORS.dark} />
          </View>
          <Text style={rowStyles.label}>{item.label}</Text>
          <ChevronRight size={20} color={COLORS.iconIdle} />
        </View>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.6,
  },
});

export default MenuRow;
