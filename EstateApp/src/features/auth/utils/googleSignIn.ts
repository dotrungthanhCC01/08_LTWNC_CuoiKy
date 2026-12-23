import {
  GoogleSignin,
  isErrorWithCode,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import { ApiError } from '../../../shared/api/apiClient';
import { GOOGLE_WEB_CLIENT_ID } from '../../../shared/config/config';

let configured = false;

const DEVELOPER_ERROR = '10';

const userError = (message: string, code: string, detail?: unknown) => {
  if (__DEV__ && detail) console.warn('[google]', code, detail);
  return new ApiError(message, 0, code);
};

export const getGoogleIdToken = async (): Promise<string | null> => {
  if (!GOOGLE_WEB_CLIENT_ID) {
    throw userError('Đăng nhập Google chưa được cấu hình.', 'GOOGLE_NOT_CONFIGURED', 'Thiếu GOOGLE_WEB_CLIENT_ID trong .env của app');
  }
  if (!configured) {
    GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID });
    configured = true;
  }

  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    await GoogleSignin.signOut().catch(() => undefined);
    const res = await GoogleSignin.signIn();
    if (res.type === 'cancelled') return null;
    if (!res.data.idToken) {
      throw userError('Không lấy được thông tin tài khoản Google.', 'GOOGLE_NO_ID_TOKEN', 'idToken null — kiểm tra webClientId');
    }
    return res.data.idToken;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    if (isErrorWithCode(e)) {
      if (e.code === statusCodes.SIGN_IN_CANCELLED) return null;
      if (e.code === statusCodes.IN_PROGRESS) return null;
      if (e.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        throw userError('Máy chưa có hoặc cần cập nhật Google Play Services.', 'GOOGLE_PLAY_SERVICES', e);
      }
      if (e.code === DEVELOPER_ERROR) {
        throw userError(
          'Đăng nhập Google chưa được cấu hình cho ứng dụng này.',
          'GOOGLE_DEVELOPER_ERROR',
          'DEVELOPER_ERROR: tạo OAuth Client ID loại Android (package com.estateapp + SHA-1 keystore) cùng project với Web Client ID',
        );
      }
    }
    throw userError('Đăng nhập Google không thành công, vui lòng thử lại.', 'GOOGLE_SIGN_IN_FAILED', e);
  }
};

