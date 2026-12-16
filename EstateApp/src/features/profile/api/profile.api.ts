// API của feature "profile" — mẫu: features/auth/api/auth.api.ts
import { apiRequest } from '../../../shared/api/apiClient';
import { toAuthUser } from '../../auth/api/auth.api';
import { BackendUser } from '../../auth/types/auth.types';
import { UpdateProfileInput } from '../types/profile.types';

export const profileApi = {
  // Sửa họ tên / số điện thoại của tôi. BE trả lại user mới → đổi sang AuthUser để lưu store
  updateMe: (input: UpdateProfileInput) =>
    apiRequest<BackendUser>('/users/me', {
      method: 'PATCH',
      body: input,
    }).then(toAuthUser),
};
