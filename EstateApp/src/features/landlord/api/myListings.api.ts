import { apiRequest, apiRequestAll } from '../../../shared/api/apiClient';
import {
  City,
  District,
  ListingInput,
  MyListing,
} from '../types/landlord.types';

// API quản lý tin đăng của chủ trọ — service listing (/api/v1/listings), cần đăng nhập role LANDLORD.
// Chi tiết tin của mình lấy từ /listings/mine: GET /listings/:id chỉ trả tin ĐÃ DUYỆT (công khai).
export const myListingsApi = {
  mine: () => apiRequestAll<MyListing>('/listings/mine'),

  create: (input: ListingInput) =>
    apiRequest<MyListing>('/listings', { method: 'POST', body: input }),

  // Gửi một phần: chỉ trường đổi. BE bắt đi theo cặp: cityId + districtId, lat + lng
  update: (id: string, patch: Partial<Omit<ListingInput, 'listingType'>>) =>
    apiRequest<MyListing>(`/listings/${id}`, { method: 'PATCH', body: patch }),

  hide: (id: string) =>
    apiRequest<MyListing>(`/listings/${id}/hide`, { method: 'POST' }),
  unhide: (id: string) =>
    apiRequest<MyListing>(`/listings/${id}/unhide`, { method: 'POST' }),
  // Xóa mềm. Tin đang giữ chỗ / đã đặt cọc → BE trả 409
  remove: (id: string) =>
    apiRequest<void>(`/listings/${id}`, { method: 'DELETE' }),

  // Ảnh: xin link PUT ký sẵn → PUT thẳng file lên S3 → báo BE xác nhận key
  uploadUrl: (id: string, contentType: string) =>
    apiRequest<{ uploadUrl: string; key: string; expiresInSeconds: number }>(
      `/listings/${id}/images/upload-url`,
      { method: 'POST', body: { contentType } },
    ),
  confirmImage: (id: string, key: string) =>
    apiRequest<{ id: string; url: string; sortOrder: number }>(
      `/listings/${id}/images`,
      {
        method: 'POST',
        body: { key },
      },
    ),

  cities: () =>
    apiRequest<City[]>('/cities', { query: { pageSize: 50 }, auth: false }),
  districts: (cityId: string) =>
    apiRequest<District[]>('/districts', {
      query: { cityId, pageSize: 50 },
      auth: false,
    }),
};

// PUT file ảnh lên link ký sẵn. KHÔNG đổi host của link (chữ ký S3 gắn với host) — chạy máy ảo với S3 local
// thì cần `adb reverse tcp:9000 tcp:9000` để "localhost:9000" trong máy ảo trỏ về máy tính.
export const putImage = async (
  uploadUrl: string,
  fileUri: string,
  contentType: string,
) => {
  const blob = await (await fetch(fileUri)).blob();
  const res = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': contentType },
    body: blob,
  });
  if (!res.ok) throw new Error(`Tải ảnh lên thất bại (HTTP ${res.status})`);
};

// Tải lần lượt từng ảnh (giữ đúng thứ tự). Ảnh lỗi không chặn ảnh sau → trả số ảnh lỗi để báo người dùng
export const uploadImages = async (
  listingId: string,
  images: { uri: string; type: string }[],
  onProgress?: (done: number) => void,
) => {
  let failed = 0;
  for (let i = 0; i < images.length; i++) {
    try {
      const { uploadUrl, key } = await myListingsApi.uploadUrl(
        listingId,
        images[i].type,
      );
      await putImage(uploadUrl, images[i].uri, images[i].type);
      await myListingsApi.confirmImage(listingId, key);
    } catch {
      failed++;
    }
    onProgress?.(i + 1);
  }
  return failed;
};
