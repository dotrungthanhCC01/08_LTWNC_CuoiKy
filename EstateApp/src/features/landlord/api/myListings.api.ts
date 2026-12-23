import { ApiError, apiRequest, apiRequestAll } from '../../../shared/api/apiClient';
import {
  City,
  District,
  ListingInput,
  MyListing,
} from '../types/landlord.types';

export const myListingsApi = {
  mine: () => apiRequestAll<MyListing>('/listings/mine'),

  create: (input: ListingInput) =>
    apiRequest<MyListing>('/listings', { method: 'POST', body: input }),

  update: (id: string, patch: Partial<Omit<ListingInput, 'listingType'>>) =>
    apiRequest<MyListing>(`/listings/${id}`, { method: 'PATCH', body: patch }),

  hide: (id: string) =>
    apiRequest<MyListing>(`/listings/${id}/hide`, { method: 'POST' }),
  unhide: (id: string) =>
    apiRequest<MyListing>(`/listings/${id}/unhide`, { method: 'POST' }),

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

export const putImage = async (
  uploadUrl: string,
  fileUri: string,
  contentType: string,
) => {
  const fail = (detail: unknown) => {
    if (__DEV__) console.warn('[upload]', detail);
    return new ApiError('Tải ảnh lên thất bại, vui lòng thử lại.', 0, 'UPLOAD_FAILED');
  };
  let res: Response;
  try {
    const blob = await (await fetch(fileUri)).blob();
    res = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': contentType },
      body: blob,
    });
  } catch (e) {
    throw fail(e);
  }
  if (!res.ok) throw fail(`HTTP ${res.status}`);
};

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
