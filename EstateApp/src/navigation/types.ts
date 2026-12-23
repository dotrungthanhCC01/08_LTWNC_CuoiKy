import type {
  NavigatorScreenParams,
  RouteProp,
} from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { ListingFilters } from '../features/listings/types/listing.types';

export type AuthStackParamList = {
  Onboarding: undefined;
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  VerifyOtp: { email: string; resend?: boolean };
  ResetPassword: { email?: string } | undefined;
};

export type SharedStackParamList = {
  EditProfile: undefined;
  ChangePassword: undefined;
  AppInfo: { kind: 'support' | 'terms' };
  Viewings: undefined;
  Notifications: undefined;
  NotificationDetail: { id: string };
  ChatList: undefined;
  ChatRoom: { conversationId: string; askingListingId?: string; askingTitle?: string };
};

export type ClientTabParamList = {
  HomeTab: undefined;
  SearchTab:
    | {
        title?: string;
        filters?: ListingFilters;
        autoFocus?: boolean;
        openFilter?: boolean;
        nonce: number;
      }
    | undefined;
  FavoriteTab: undefined;
  MapTab: undefined;
  ProfileTab: undefined;
};

export type ClientStackParamList = SharedStackParamList & {
  ClientTabs: NavigatorScreenParams<ClientTabParamList>;
  PropertyDetail: { id: string; title?: string };
  ImageGallery: { images: string[]; index?: number };
  DepositConfirmation: { propertyId: string };
  PaymentQR: { depositId: string };
  PaymentResult: { depositId: string };
  Transactions: undefined;
  TransactionDetail: { id: string };
  MyRentals: undefined;
};

export type LandlordTabParamList = {
  DashboardTab: undefined;
  PropertiesTab: undefined;
  CreateTab: undefined;
  OrdersTab: undefined;
  AccountTab: undefined;
};

export type LandlordStackParamList = SharedStackParamList & {
  LandlordTabs: NavigatorScreenParams<LandlordTabParamList>;
  CreateProperty: undefined;
  EditProperty: { id: string };
  PropertyManagementDetail: { id: string };
  OrderDetail: { id: string };
  WalletHistory: undefined;
  Withdraw: { depositId?: string } | undefined;
  WithdrawalHistory: undefined;
  BankAccount: undefined;
};

export type AuthNavProp = NativeStackNavigationProp<AuthStackParamList>;
export type ClientNavProp = NativeStackNavigationProp<ClientStackParamList>;
export type LandlordNavProp = NativeStackNavigationProp<LandlordStackParamList>;
export type SharedNavProp = NativeStackNavigationProp<SharedStackParamList>;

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
