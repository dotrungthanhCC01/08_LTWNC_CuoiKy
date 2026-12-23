import { StyleSheet, Text, View } from 'react-native'
import React from 'react'
import { COLORS } from '../theme/colors';

interface MediaHeaderProps {
  media: React.ReactNode;     // phần hình bên trái: màn nào tự vẽ
  title: string;
  children?: React.ReactNode; // dòng phụ bên dưới: badge, địa chỉ...
}

const MediaHeader = ({ media, title, children }: MediaHeaderProps) => (
  <View style={styles.row}>
    {media}
    <View style={styles.info}>
      <Text style={styles.title} numberOfLines={2}>{title}</Text>
      {children}
    </View>
  </View>
);

export default MediaHeader

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  info: { flexShrink: 1, alignItems: 'flex-start', gap: 6 },
  title: { fontSize: 18, color: COLORS.foreground, fontFamily: 'PlusJakartaSans-Bold' },
});