import { API_BASE_URL, API_HOST } from '../config/config';
import { useAuthStore } from '../../features/auth/store/useAuthStore';
import { AuthTokens } from '../../features/auth/types/auth.types';
import {
  ApiErrorBody,
  ApiSuccess,
  PaginatedResult,
} from './api.types';

export const NETWORK_MESSAGE = 'Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.';
export const SERVER_MESSAGE = 'Hệ thống đang gặp sự cố, vui lòng thử lại sau ít phút.';
export const TIMEOUT_MESSAGE = 'Máy chủ phản hồi quá lâu. Vui lòng thử lại.';
const TIMEOUT_MS = 15000;

const devLog = (...args: unknown[]) => {
  if (__DEV__) console.warn('[api]', ...args);
};

export type ApiErrorDetail = { field: string; errors: string[] };

export class ApiError extends Error {
  status: number;
  code: string;
  details: ApiErrorDetail[];

  constructor(message: string, status: number, code: string, details: ApiErrorDetail[] = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const parseDetails = (raw: unknown): ApiErrorDetail[] =>
  Array.isArray(raw)
    ? raw
        .filter(d => d && typeof d.field === 'string')
        .map(d => ({
          field: d.field as string,
          errors: Array.isArray(d.errors) ? d.errors.filter((x: unknown) => typeof x === 'string') : [],
        }))
    : [];

type Query = Record<string, string | number | boolean | undefined | null>;

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Query;
  auth?: boolean;
  headers?: Record<string, string>;
};

const buildUrl = (path: string, query?: Query) => {
  const params = Object.entries(query ?? {})
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(
      ([key, value]) =>
        `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`,
    )
    .join('&');
  return `${API_BASE_URL}${path}${params ? `?${params}` : ''}`;
};

const sendOnce = async <T>(
  path: string,
  { method = 'GET', body, query, auth = true, headers }: RequestOptions,
): Promise<ApiSuccess<T>> => {
  const accessToken = auth
    ? useAuthStore.getState().tokens?.accessToken
    : undefined;

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, TIMEOUT_MS);

  let response: Response;
  let json: unknown;
  try {
    response = await fetch(buildUrl(path, query), {
      signal: controller.signal,
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    json = await response.json().catch(() => null);
  } catch (e) {
    if (timedOut) {
      devLog(`${method} ${path}: quá ${TIMEOUT_MS / 1000} giây không phản hồi`);
      throw new ApiError(TIMEOUT_MESSAGE, 0, 'TIMEOUT');
    }
    devLog(`${method} ${path}: không tới được ${API_BASE_URL} — BE (Docker) đã chạy chưa?`, e);
    throw new ApiError(NETWORK_MESSAGE, 0, 'NETWORK_ERROR');
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    const error = (json as ApiErrorBody | null)?.error;
    if (response.status >= 500 || !error?.message) {
      devLog(`${method} ${path} → HTTP ${response.status}`, json);
    }
    throw new ApiError(
      response.status >= 500 ? SERVER_MESSAGE : error?.message ?? 'Có lỗi xảy ra, vui lòng thử lại.',
      response.status,
      error?.code ?? 'UNKNOWN_ERROR',
      parseDetails(error?.details),
    );
  }

  if (json === null) {
    return { data: undefined as T, meta: {} as ApiSuccess<T>['meta'] };
  }
  return json as ApiSuccess<T>;
};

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
      if (error instanceof ApiError && error.status !== 0) signOut();
      return false;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
};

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

export const apiRequest = async <T>(
  path: string,
  options?: RequestOptions,
): Promise<T> => (await send<T>(path, options)).data;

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

export const newIdempotencyKey = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

export const toDeviceUrl = (url?: string | null) =>
  url ? url.replace(/\/\/(localhost|127\.0\.0\.1)(?=[:/])/, `//${API_HOST}`) : '';
