import { API_BASE_URL, API_HOST } from '../config/config';
import { useAuthStore } from '../../features/auth/store/useAuthStore';
import { AuthTokens } from '../../features/auth/types/auth.types';
import {
  ApiErrorBody,
  ApiSuccess,
  PaginatedResult,
} from './api.types';

// Lỗi gom về 1 dạng: màn hình chỉ cần hiện error.message, cần xử lý riêng thì xét error.code
export class ApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

type Query = Record<string, string | number | boolean | undefined | null>;

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Query;
  // false = API công khai (đăng nhập, đăng ký...): không gắn token, không tự refresh khi 401
  auth?: boolean;
  // Header thêm, vd { 'Idempotency-Key': newIdempotencyKey() } cho route BE bắt buộc (tạo lệnh rút, đặt cọc)
  headers?: Record<string, string>;
};

const buildUrl = (path: string, query?: Query) => {
  const params = Object.entries(query ?? {})
    // Bỏ tham số rỗng để không gửi "?keyword=" lên BE
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(
      ([key, value]) =>
        `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`,
    )
    .join('&');
  return `${API_BASE_URL}${path}${params ? `?${params}` : ''}`;
};

// Gọi fetch 1 lần, trả về nguyên khung { data, meta } hoặc ném ApiError
const sendOnce = async <T>(
  path: string,
  { method = 'GET', body, query, auth = true, headers }: RequestOptions,
): Promise<ApiSuccess<T>> => {
  // Đọc token thẳng từ store (ngoài component nên dùng getState thay cho hook)
  const accessToken = auth
    ? useAuthStore.getState().tokens?.accessToken
    : undefined;

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    // fetch chỉ ném lỗi khi KHÔNG tới được máy chủ (BE chưa chạy, sai IP, mất mạng)
    throw new ApiError(
      'Không kết nối được máy chủ. Kiểm tra BE (Docker) đã chạy chưa.',
      0,
      'NETWORK_ERROR',
    );
  }

  // 204 hoặc body rỗng → không có JSON
  const json = await response.json().catch(() => null);

  if (!response.ok) {
    const error = (json as ApiErrorBody | null)?.error;
    throw new ApiError(
      error?.message ?? `Có lỗi xảy ra (HTTP ${response.status})`,
      response.status,
      error?.code ?? 'UNKNOWN_ERROR',
    );
  }

  // 204 No Content (vd DELETE /listings/:id): không có khung { data, meta } → trả data rỗng thay vì lỗi null
  if (json === null) {
    return { data: undefined as T, meta: {} as ApiSuccess<T>['meta'] };
  }
  return json as ApiSuccess<T>;
};

// Nhiều request cùng gặp 401 → chỉ gọi /auth/refresh MỘT lần, các request khác chờ chung
let refreshing: Promise<boolean> | null = null;

const refreshTokens = () => {
  refreshing ??= (async () => {
    const { tokens, setTokens, signOut } = useAuthStore.getState();
    if (!tokens?.refreshToken) return false;
    try {
      const res = await sendOnce<AuthTokens>('/auth/refresh', {
        method: 'POST',
        body: { refreshToken: tokens.refreshToken },
        auth: false,
      });
      setTokens(res.data);
      return true;
    } catch (error) {
      // BE từ chối refreshToken → hết phiên, RootNavigator tự về màn Đăng nhập
      if (error instanceof ApiError && error.status !== 0) signOut();
      return false;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
};

// accessToken sống 15 phút: gặp 401 thì refresh rồi gọi lại đúng 1 lần
const send = async <T>(
  path: string,
  options: RequestOptions = {},
): Promise<ApiSuccess<T>> => {
  try {
    return await sendOnce<T>(path, options);
  } catch (error) {
    const canRefresh =
      options.auth !== false &&
      error instanceof ApiError &&
      error.status === 401 &&
      !!useAuthStore.getState().tokens?.refreshToken;
    if (!canRefresh || !(await refreshTokens())) throw error;
    return sendOnce<T>(path, options);
  }
};

// Dùng cho hầu hết API: trả thẳng phần data
export const apiRequest = async <T>(
  path: string,
  options?: RequestOptions,
): Promise<T> => (await send<T>(path, options)).data;

// Dùng cho API danh sách có phân trang (vd GET /listings?page=1&pageSize=10)
export const apiRequestPaginated = async <T>(
  path: string,
  options?: RequestOptions,
): Promise<PaginatedResult<T>> => {
  const { data, meta } = await send<T[]>(path, options);
  return {
    items: data,
    page: meta.page ?? 1,
    pageSize: meta.pageSize ?? data.length,
    total: meta.total ?? data.length,
    totalPages: meta.totalPages ?? 1,
  };
};

// Lấy HẾT các trang của 1 danh sách (BE giới hạn pageSize ≤ 50) — dùng cho danh sách ngắn
// mà màn hình cần đủ để tính tổng (đơn cọc, lệnh rút, giao dịch của 1 người)
export const apiRequestAll = async <T>(
  path: string,
  options: RequestOptions = {},
  maxPages = 20,
): Promise<T[]> => {
  const all: T[] = [];
  for (let page = 1; page <= maxPages; page++) {
    const res = await apiRequestPaginated<T>(path, {
      ...options,
      query: { ...options.query, page, pageSize: 50 },
    });
    all.push(...res.items);
    if (page >= res.totalPages) break;
  }
  return all;
};

// Khoá chống gửi trùng cho route BE gắn @Idempotent (gửi lại cùng khoá → BE trả kết quả cũ, không tạo 2 lần)
export const newIdempotencyKey = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

// Ảnh BE lưu trên S3 có URL dạng http://localhost:9000/... — máy ảo không mở được "localhost"
// → đổi sang địa chỉ máy tính nhìn từ thiết bị. Dùng: <Image source={{ uri: toDeviceUrl(url) }} />
export const toDeviceUrl = (url?: string | null) =>
  url ? url.replace(/\/\/(localhost|127\.0\.0\.1)(?=[:/])/, `//${API_HOST}`) : '';
