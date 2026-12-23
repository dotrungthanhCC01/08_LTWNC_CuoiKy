import { apiRequest } from '../../../shared/api/apiClient';
import { toAuthUser } from '../../auth/api/auth.api';
import { BackendUser } from '../../auth/types/auth.types';
import { UpdateProfileInput } from '../types/profile.types';

export const profileApi = {
  updateMe: (input: UpdateProfileInput) =>
    apiRequest<BackendUser>('/users/me', {
      method: 'PATCH',
      body: input,
    }).then(toAuthUser),
};
