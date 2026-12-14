// Vai trò khớp với BE: TENANT = người mua/thuê, LANDLORD = chủ nhà/chủ trọ.
// RootNavigator dựa vào role để mở đúng giao diện.
export type UserRole = 'TENANT' | 'LANDLORD';

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
};
