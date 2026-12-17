import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/colors';

interface CardProps {
  title?: string;
  children: React.ReactNode;
  headerAction?: React.ReactNode;
}

// Khung card trắng bo góc: hàng tiêu đề (+ nút tuỳ chọn) rồi tới nội dung
const Card = ({ title, children, headerAction }: CardProps) => (
  <View style={styles.card}>
    {title || headerAction ? (
  <View style={styles.header}>
    <Text style={styles.title}>{title}</Text>
    {headerAction}
  </View>) : null}
    {children}
  </View>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 4,
    boxShadow: '0px 4px 16px rgba(0, 0, 0, 0.06)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  title: {
    fontSize: 16,
    color: COLORS.foreground,
    fontFamily: 'PlusJakartaSans-SemiBold',
  },
});

export default Card;
