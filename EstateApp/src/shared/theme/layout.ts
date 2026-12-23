export const TAB_BAR_HEIGHT = 65;
export const TAB_BAR_GAP = 12;
export const TAB_CENTER_RAISE = 32;

export const getTabBarSpace = (insetBottom: number) =>
  TAB_BAR_HEIGHT + TAB_CENTER_RAISE + TAB_BAR_GAP + insetBottom + 16;
