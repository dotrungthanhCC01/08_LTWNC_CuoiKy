// Kích thước thanh tab dưới đáy — dùng chung cho BottomTabNavigator và các màn hình
// (để tính padding đáy cho nội dung, tránh bị thanh tab đè lên)
export const TAB_BAR_HEIGHT = 65;
// Khoảng hở giữa thanh tab và mép dưới / thanh vuốt home
export const TAB_BAR_GAP = 12;

// Tổng khoảng nội dung cần chừa ở đáy: thanh tab + khoảng hở + vùng an toàn + thêm cho thoáng
export const getTabBarSpace = (insetBottom: number) =>
  TAB_BAR_HEIGHT + TAB_BAR_GAP + insetBottom + 15;
