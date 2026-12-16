import { StyleSheet } from 'react-native';
import { COLORS } from '../../../shared/theme/colors';

// Style dùng chung cho InfoRow và MenuRow để 2 loại dòng thẳng hàng nhau
export const rowStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
  },
  // Đường kẻ dưới mỗi dòng (dòng cuối card thì bỏ)
  divider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    flex: 1,
    fontSize: 15,
    color: COLORS.foreground,
    fontFamily: 'PlusJakartaSans-Medium',
  },
});
