import type {
  NavigatorScreenParams,
  RouteProp,
} from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { ListingFilters } from '../features/listings/types/listing.types';

// ───────────── Chưa đăng nhập ─────────────
export type AuthStackParamList = {
  Onboarding: undefined;
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  // resend = true: vào từ màn Đăng nhập (tài khoản chưa xác thực) → tự gửi lại mã khi mở màn
  VerifyOtp: { email: string; resend?: boolean };
  ResetPassword: { email?: string } | undefined;
};

// ───────────── Màn dùng chung cho cả 2 role ─────────────
// Khai báo ở cả ClientStack lẫn LandlordStack → màn dùng chung gọi navigate như nhau
export type SharedStackParamList = {
  Profile: undefined;
  EditProfile: undefined;
  ChangePassword: undefined;
  Notifications: undefined;
  NotificationDetail: { id: string };
  // Chat (Thông): danh sách hội thoại + khung chat.
  // askingListingId: vào từ nút "Nhắn tin" ở chi tiết tin → tin đầu tiên gửi đi kèm thẻ tin đó
  ChatList: undefined;
  ChatRoom: { conversationId: string; askingListingId?: string; askingTitle?: string };
};

// ───────────── Client: người mua / người thuê ─────────────
export type ClientTabParamList = {
  HomeTab: undefined;
  SearchTab: undefined;
  FavoriteTab: undefined;
  MapTab: undefined;
  ProfileTab: undefined;
};

export type ClientStackParamList = SharedStackParamList & {
  ClientTabs: NavigatorScreenParams<ClientTabParamList>;
  // Danh sách tin theo bộ lọc có sẵn (vd: bấm 1 tỉnh ở trang chủ)
  PropertyList:
    | { title?: string; filters?: ListingFilters; autoFocus?: boolean; openFilter?: boolean }
    | undefined;
  PropertyDetail: { id: string; title?: string };
  // Xem ảnh toàn màn: truyền sẵn danh sách link ảnh + ảnh đang mở
  ImageGallery: { images: string[]; index?: number };
  DepositConfirmation: { propertyId: string };
  PaymentQR: { depositId: string };
  PaymentResult: { depositId: string };
  Transactions: undefined;
  TransactionDetail: { id: string };
};

// ───────────── Landlord: chủ nhà / chủ trọ ─────────────
export type LandlordTabParamList = {
  DashboardTab: undefined;
  PropertiesTab: undefined;
  // Nút "+" ở giữa: không có màn riêng, bấm vào mở CreateProperty toàn màn hình
  CreateTab: undefined;
  OrdersTab: undefined;
  WalletTab: undefined;
};

export type LandlordStackParamList = SharedStackParamList & {
  LandlordTabs: NavigatorScreenParams<LandlordTabParamList>;
  CreateProperty: undefined;
  EditProperty: { id: string };
  PropertyManagementDetail: { id: string };
  OrderDetail: { id: string };
  WalletHistory: undefined;
  // depositId: vào từ chi tiết đơn → chọn sẵn đơn đó
  Withdraw: { depositId?: string } | undefined;
  WithdrawalHistory: undefined;
};

// ───────────── Kiểu navigation dùng trong useNavigation<...>() ─────────────
export type AuthNavProp = NativeStackNavigationProp<AuthStackParamList>;
export type ClientNavProp = NativeStackNavigationProp<ClientStackParamList>;
export type LandlordNavProp = NativeStackNavigationProp<LandlordStackParamList>;
export type SharedNavProp = NativeStackNavigationProp<SharedStackParamList>;

// Kiểu route dùng trong useRoute<...>(), vd: useRoute<ClientRoute<'PropertyDetail'>>()
export type ClientRoute<T extends keyof ClientStackParamList> = RouteProp<
  ClientStackParamList,
  T
>;
export type LandlordRoute<T extends keyof LandlordStackParamList> = RouteProp<
  LandlordStackParamList,
  T
>;
export type SharedRoute<T extends keyof SharedStackParamList> = RouteProp<
  SharedStackParamList,
  T
>;

export type AuthRoute<T extends keyof AuthStackParamList> = RouteProp<
  AuthStackParamList,
  T
>;
