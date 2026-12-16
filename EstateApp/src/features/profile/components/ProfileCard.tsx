import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../../../shared/theme/colors';

interface ProfileCardProps {
  // Tiêu đề card, vd "Thông tin cá nhân"
  title?: string;
  // Nội dung bên trong card (InfoRow, MenuRow...)
  children: React.ReactNode;
  // Nút ở góc phải hàng tiêu đề, vd "Chỉnh sửa". Không truyền thì không hiện.
  headerAction?: React.ReactNode;
}

// Khung card trắng bo góc: hàng tiêu đề (+ nút tuỳ chọn) rồi tới nội dung
const ProfileCard = ({ title, children, headerAction }: ProfileCardProps) => (
  <View style={styles.card}>
    <View style={styles.header}>
      <Text style={styles.title}>{title}</Text>
      {headerAction}
    </View>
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

export default ProfileCard;
