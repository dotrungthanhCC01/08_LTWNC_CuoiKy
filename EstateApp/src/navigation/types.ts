import type {
  NavigatorScreenParams,
  RouteProp,
} from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

// ───────────── Chưa đăng nhập ─────────────
export type AuthStackParamList = {
  Onboarding: undefined;
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
};

// ───────────── Màn dùng chung cho cả 2 role ─────────────
// Khai báo ở cả ClientStack lẫn LandlordStack → màn dùng chung gọi navigate như nhau
export type SharedStackParamList = {
  Profile: undefined;
  EditProfile: undefined;
  ChangePassword: undefined;
  Notifications: undefined;
  NotificationDetail: { id: string };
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
  Filter: undefined;
  PropertyList: undefined;
  PropertyDetail: { id: string; title: string };
  ImageGallery: { id: string };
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
  Withdraw: undefined;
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
